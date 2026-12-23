// Control panel JSON API.

import { AppError, toAppError } from './errors.js';
import { sendJson, readJson, parseCookies, serializeCookie, clientIp, isSecureRequest } from './http.js';
import {
  ALLOWED_DOMAINS,
  SESSION_COOKIE,
  createSessionToken,
  verifySessionToken,
  verifyPassword,
  normalizePublicUrl,
} from './config.js';
import { normalizeDavInput, parentDav, joinDav, validateFileName, isDescendantDav } from './paths.js';
import { createQrLoginManager } from './terabox-qr.js';

const SESSION_MAX_AGE = 7 * 24 * 60 * 60;
// 7 dominios × 12 s = 84 s como máximo, por debajo del corte de 100 s de Cloudflare.
const TEST_PROBE_TIMEOUT_MS = 12000;

function configView(ctx) {
  const cfg = ctx.store.config;
  return {
    remote: ctx.store.publicRemote(),
    site: { publicUrl: cfg.site.publicUrl },
    auth: { user: cfg.auth.user },
    webdavUrl: ctx.store.webdavUrl(),
    domains: ALLOWED_DOMAINS,
  };
}

async function statusView(ctx, force = false) {
  const cfg = ctx.store.config;
  const connection = await ctx.files.connectionStatus({ force });
  return {
    app: {
      name: 'terabox-webdav',
      version: ctx.version,
      uptime: Math.round(process.uptime()),
      startedAt: ctx.logs.stats.startedAt,
    },
    rclone: ctx.rcloneInfo,
    connection,
    webdav: { url: ctx.store.webdavUrl(), user: cfg.auth.user, remote: cfg.remote.name, root: cfg.remote.root },
    stats: ctx.logs.stats,
  };
}

export function createApiHandler(ctx) {
  const loginAttempts = new Map();
  const qrLogin = createQrLoginManager(ctx);

  function rateAllowed(ip) {
    const now = Date.now();
    for (const [key, value] of loginAttempts) {
      if (value.resetAt <= now) loginAttempts.delete(key);
    }
    const entry = loginAttempts.get(ip);
    return !entry || entry.count < 10;
  }

  function registerFailure(ip) {
    const now = Date.now();
    const entry = loginAttempts.get(ip);
    if (!entry || entry.resetAt <= now) loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    else entry.count += 1;
    if (loginAttempts.size > 5000) loginAttempts.clear();
  }

  function getSession(req) {
    const cookies = parseCookies(req);
    const token = cookies[SESSION_COOKIE];
    return token ? verifySessionToken(ctx.store, token) : null;
  }

  function setSessionCookie(req, res, user) {
    const token = createSessionToken(ctx.store, user);
    res.setHeader(
      'Set-Cookie',
      serializeCookie(SESSION_COOKIE, token, { maxAge: SESSION_MAX_AGE, secure: isSecureRequest(req) })
    );
  }

  function clearSessionCookie(req, res) {
    res.setHeader('Set-Cookie', serializeCookie(SESSION_COOKIE, '', { maxAge: 0, secure: isSecureRequest(req) }));
  }

  function panelLog(method, pathname, message, { level = 'info', status = 200 } = {}) {
    ctx.logs.add({ level, source: 'panel', method, path: pathname, status, message });
  }

  return async function handleApi(req, res) {
    const method = (req.method || 'GET').toUpperCase();
    let url;
    try {
      url = new URL(req.url || '/', 'http://panel.local');
    } catch {
      sendJson(res, 400, { error: 'Solicitud no válida.' });
      return;
    }
    const pathname = url.pathname;
    const started = Date.now();
    let counted = false;

    try {
      // Protección CSRF: las mutaciones exigen un encabezado que un formulario externo no puede poner.
      if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && req.headers['x-requested-with'] !== 'tbx-panel') {
        throw new AppError(403, 'Solicitud no permitida.');
      }

      if (pathname === '/api/login') {
        if (method !== 'POST') throw new AppError(405, 'Método no permitido.');
        const ip = clientIp(req);
        if (!rateAllowed(ip)) throw new AppError(429, 'Demasiados intentos fallidos. Espera unos minutos antes de volver a probar.');
        const body = await readJson(req);
        const user = String(body.user || '').trim();
        const pass = String(body.pass || '');
        const auth = ctx.store.config.auth;
        const ok = user === auth.user && verifyPassword(pass, auth.salt, auth.hash);
        if (!ok) {
          registerFailure(ip);
          panelLog('POST', '/api/login', `Intento de inicio de sesión fallido desde ${ip}`, { level: 'warn', status: 401 });
          throw new AppError(401, 'Usuario o contraseña incorrectos.');
        }
        loginAttempts.delete(ip);
        setSessionCookie(req, res, auth.user);
        panelLog('POST', '/api/login', 'Sesión iniciada en el panel');
        sendJson(res, 200, { ok: true, user: auth.user, version: ctx.version });
        return;
      }

      if (pathname === '/api/logout') {
        if (method !== 'POST') throw new AppError(405, 'Método no permitido.');
        clearSessionCookie(req, res);
        panelLog('POST', '/api/logout', 'Sesión cerrada en el panel');
        sendJson(res, 200, { ok: true });
        return;
      }

      const session = getSession(req);
      if (!session) throw new AppError(401, 'Sesión no iniciada.');

      if (pathname === '/api/me' && method === 'GET') {
        sendJson(res, 200, { user: session.u, version: ctx.version });
        return;
      }

      if (pathname === '/api/status' && method === 'GET') {
        sendJson(res, 200, await statusView(ctx, url.searchParams.get('refresh') === '1'));
        return;
      }

      if (pathname === '/api/logs' && method === 'GET') {
        sendJson(res, 200, { logs: ctx.logs.list(250), stats: ctx.logs.stats });
        return;
      }

      if (pathname === '/api/config' && method === 'GET') {
        sendJson(res, 200, configView(ctx));
        return;
      }

      if (pathname === '/api/config' && method === 'PUT') {
        const body = await readJson(req);
        if ('publicUrl' in body) normalizePublicUrl(body.publicUrl);
        const patch = {};
        for (const key of ['cookie', 'root', 'domain', 'deletePermanently', 'uploadThreads']) {
          if (key in body) patch[key] = body[key];
        }
        let probe = null;
        if (Object.keys(patch).length) {
          const before = ctx.store.config.remote;
          const prev = { cookie: before.cookie, root: before.root, domain: before.domain };
          ctx.store.updateRemote(patch);
          const after = ctx.store.config.remote;
          if (after.cookie !== prev.cookie || after.root !== prev.root || after.domain !== prev.domain) {
            ctx.files.invalidateQuota();
          }
          // Al guardar una cookie nueva a mano, prueba también los demás dominios.
          if (after.cookie !== prev.cookie) {
            probe = await ctx.files.useWorkingDomain({ timeoutMs: TEST_PROBE_TIMEOUT_MS });
          }
        }
        if ('publicUrl' in body) ctx.store.updateSite({ publicUrl: body.publicUrl });
        if (probe && probe.connected) {
          const changed = probe.domainChanged ? `; dominio cambiado a ${probe.domain} porque el anterior no conectaba` : '';
          panelLog('PUT', '/api/config', `Configuración actualizada y conexión verificada${changed}`);
        } else if (probe && probe.connection && probe.connection.configured === false) {
          panelLog('PUT', '/api/config', 'Configuración actualizada sin cookie de TeraBox');
        } else if (probe) {
          const detail = probe.connection && probe.connection.error ? `: ${probe.connection.error}` : '';
          panelLog('PUT', '/api/config', `Configuración guardada, pero ningún dominio de TeraBox conecta${detail}`, { level: 'warn', status: 502 });
        } else {
          panelLog('PUT', '/api/config', 'Configuración actualizada');
        }
        const payload = configView(ctx);
        if (probe) payload.probe = probe;
        sendJson(res, 200, payload);
        return;
      }

      if (pathname === '/api/config/test' && method === 'POST') {
        const probe = await ctx.files.useWorkingDomain({ timeoutMs: TEST_PROBE_TIMEOUT_MS });
        const connection = probe.connection || {
          ok: false,
          configured: !!ctx.store.config.remote.cookie,
          error: 'No se pudo probar la conexión con TeraBox.',
          latencyMs: null,
          checkedAt: null,
          quota: null,
        };
        if (connection.ok) {
          const changed = probe.domainChanged ? `; dominio cambiado a ${probe.domain} porque el anterior no conectaba` : '';
          panelLog('POST', '/api/config/test', `Conexión con TeraBox verificada${changed}`);
        } else if (connection.configured === false) {
          panelLog('POST', '/api/config/test', `Prueba de conexión fallida: ${connection.error}`, { level: 'warn' });
        } else {
          panelLog('POST', '/api/config/test', `Ningún dominio de TeraBox conecta: ${connection.error || 'error desconocido'}`, { level: 'warn' });
        }
        sendJson(res, 200, {
          connection,
          connected: probe.connected,
          domain: probe.domain,
          previousDomain: probe.previousDomain,
          domainChanged: probe.domainChanged,
        });
        return;
      }

      if (pathname === '/api/config/cleanup' && method === 'POST') {
        if (!ctx.store.config.remote.cookie) throw new AppError(400, 'Configura primero la cookie de TeraBox.');
        await ctx.rclone.cleanup();
        ctx.files.invalidateQuota();
        panelLog('POST', '/api/config/cleanup', 'Papelera de TeraBox vaciada');
        sendJson(res, 200, { ok: true });
        return;
      }

      if (pathname === '/api/config/qr' && method === 'POST') {
        sendJson(res, 200, await qrLogin.start());
        return;
      }

      let qrMatch = /^\/api\/config\/qr\/([A-Za-z0-9_-]{16,64})$/.exec(pathname);
      if (qrMatch && method === 'GET') {
        sendJson(res, 200, await qrLogin.poll(qrMatch[1]));
        return;
      }

      qrMatch = /^\/api\/config\/qr\/([A-Za-z0-9_-]{16,64})\/cancel$/.exec(pathname);
      if (qrMatch && method === 'POST') {
        qrLogin.cancel(qrMatch[1]);
        sendJson(res, 200, { ok: true });
        return;
      }

      if (pathname === '/api/files' && method === 'GET') {
        const p = normalizeDavInput(url.searchParams.get('path') || '/');
        const entry = await ctx.files.stat(p);
        if (!entry) throw new AppError(404, 'La carpeta no existe.');
        if (!entry.isDir) throw new AppError(400, 'La ruta no es una carpeta.');
        const list = await ctx.files.list(p);
        const entries = list
          .map((e) => ({
            name: e.name,
            path: e.davPath,
            isDir: e.isDir,
            size: e.size,
            mtime: e.mtime ? e.mtime.toISOString() : null,
            mime: e.mime,
          }))
          .sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name, 'es', { numeric: true, sensitivity: 'base' }) : a.isDir ? -1 : 1));
        sendJson(res, 200, { path: p, parent: parentDav(p), entries });
        return;
      }

      if (pathname === '/api/files/mkdir' && method === 'POST') {
        const body = await readJson(req);
        const p = normalizeDavInput(body.path);
        if (p === '/') throw new AppError(400, 'La raíz ya existe.');
        const existing = await ctx.files.stat(p);
        if (existing) throw new AppError(409, 'Ya existe un archivo o carpeta con ese nombre.');
        const parent = await ctx.files.stat(parentDav(p));
        if (!parent || !parent.isDir) throw new AppError(409, 'La carpeta contenedora no existe.');
        await ctx.files.mkdir(p);
        panelLog('POST', '/api/files/mkdir', `Carpeta creada: ${p}`);
        sendJson(res, 200, { ok: true, path: p });
        return;
      }

      if (pathname === '/api/files/rename' && method === 'POST') {
        const body = await readJson(req);
        const from = normalizeDavInput(body.from);
        const to = normalizeDavInput(body.to);
        if (from === '/' || to === '/') throw new AppError(400, 'No se puede renombrar la raíz.');
        if (from === to) throw new AppError(400, 'El nombre nuevo es igual al actual.');
        const entry = await ctx.files.stat(from);
        if (!entry) throw new AppError(404, 'El recurso ya no existe.');
        if (entry.isDir && isDescendantDav(to, from)) throw new AppError(400, 'No se puede mover una carpeta dentro de sí misma.');
        if (ctx.locks.covering(from).length || ctx.locks.covering(to).length) {
          throw new AppError(423, 'El recurso está bloqueado por un cliente WebDAV.');
        }
        const dest = await ctx.files.stat(to);
        if (dest) throw new AppError(409, 'Ya existe un archivo o carpeta con ese nombre.');
        const parent = await ctx.files.stat(parentDav(to));
        if (!parent || !parent.isDir) throw new AppError(409, 'La carpeta contenedora no existe.');
        await ctx.files.moveResource(entry, from, to);
        panelLog('POST', '/api/files/rename', `Renombrado: ${from} → ${to}`);
        sendJson(res, 200, { ok: true, from, to });
        return;
      }

      if (pathname === '/api/files/delete' && method === 'POST') {
        const body = await readJson(req);
        const paths = Array.isArray(body.paths) ? body.paths.slice(0, 200) : [];
        if (!paths.length) throw new AppError(400, 'No indicaste qué borrar.');
        const deleted = [];
        const errors = [];
        for (const raw of paths) {
          let p;
          try {
            p = normalizeDavInput(raw);
            if (p === '/') throw new AppError(400, 'No se puede borrar la raíz.');
            const entry = await ctx.files.stat(p);
            if (!entry) throw new AppError(404, 'Ya no existe.');
            if (ctx.locks.conflictFor(p, new Set(), { lockParent: true, checkDescendants: entry.isDir })) {
              throw new AppError(423, 'Está bloqueado por un cliente WebDAV.');
            }
            await ctx.files.deleteResource(entry, p);
            deleted.push(p);
          } catch (err) {
            errors.push({ path: typeof raw === 'string' ? raw : String(raw), error: toAppError(err).message });
          }
        }
        if (deleted.length) panelLog('POST', '/api/files/delete', `Eliminado: ${deleted.join(', ')}`);
        sendJson(res, 200, { ok: errors.length === 0, deleted, errors });
        return;
      }

      if (pathname === '/api/files/upload' && method === 'POST') {
        const dir = normalizeDavInput(url.searchParams.get('dir') || '/');
        const name = validateFileName(url.searchParams.get('name') || '');
        const dest = joinDav(dir, name);
        const dirEntry = await ctx.files.stat(dir);
        if (!dirEntry || !dirEntry.isDir) {
          req.resume();
          throw new AppError(404, 'La carpeta de destino no existe.');
        }
        if (ctx.locks.covering(dest).length) {
          req.resume();
          throw new AppError(423, 'El recurso está bloqueado por un cliente WebDAV.');
        }
        const result = await ctx.files.uploadFromRequest(req, dest);
        panelLog('POST', '/api/files/upload', `Subido: ${dest} (${result.size} bytes)`);
        sendJson(res, 200, { ok: true, path: dest, existed: result.existed, size: result.size });
        return;
      }

      if (pathname === '/api/files/download' && method === 'GET') {
        const p = normalizeDavInput(url.searchParams.get('path'));
        await ctx.files.serveFile(req, res, p, { head: false });
        return;
      }

      if (pathname === '/api/settings/password' && method === 'POST') {
        const body = await readJson(req);
        const auth = ctx.store.config.auth;
        const current = String(body.currentPassword || '');
        const next = String(body.newPassword || '');
        let user = auth.user;
        if (body.username !== undefined && String(body.username).trim() !== '' && String(body.username).trim() !== auth.user) {
          const candidate = String(body.username).trim();
          if (!/^[A-Za-z0-9_.-]{3,32}$/.test(candidate)) {
            throw new AppError(400, 'El usuario debe tener entre 3 y 32 caracteres (letras, números, ".", "_" o "-").');
          }
          user = candidate;
        }
        if (!verifyPassword(current, auth.salt, auth.hash)) throw new AppError(403, 'La contraseña actual no es correcta.');
        if (next.length < 8 || next.length > 200) throw new AppError(400, 'La contraseña nueva debe tener al menos 8 caracteres.');
        if (/[\u0000-\u001f\u007f]/.test(next)) throw new AppError(400, 'La contraseña nueva contiene caracteres no permitidos.');
        ctx.store.updateAuth({ user, password: next });
        setSessionCookie(req, res, user);
        panelLog('POST', '/api/settings/password', 'Credenciales del panel actualizadas');
        sendJson(res, 200, { ok: true, user });
        return;
      }

      throw new AppError(404, 'No encontrado.');
    } catch (err) {
      const ae = toAppError(err);
      if (res.headersSent) {
        if (!res.destroyed) res.destroy();
        return;
      }
      const isLoginFailure = pathname === '/api/login' && ae.status === 401;
      if (!(ae.status === 401 && !isLoginFailure)) {
        ctx.logs.add({
          level: ae.status >= 500 ? 'error' : 'warn',
          source: 'api',
          method,
          path: pathname,
          status: ae.status,
          ms: Date.now() - started,
          message: ae.message,
        });
      }
      sendJson(res, ae.status, { error: ae.message }, ae.headers);
    } finally {
      if (!counted) {
        counted = true;
        ctx.logs.count({ source: 'api', method, status: res.statusCode || 0 });
      }
    }
  };
}

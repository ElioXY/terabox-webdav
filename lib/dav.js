// WebDAV endpoints (RFC 4918, class 1 + 2 + 3): OPTIONS, PROPFIND, PROPPATCH, MKCOL,
// GET, HEAD, PUT, DELETE, COPY, MOVE, LOCK, UNLOCK.

import { AppError, toAppError } from './errors.js';
import {
  decodeSegments,
  davPath as toDavPath,
  davToRel,
  joinDav,
  parentDav,
  isDescendantDav,
  hrefFor,
  segmentsOf,
  encodeDavPath,
} from './paths.js';
import { childrenOf, escapeXml, sanitizeOwnerXml } from './xml.js';
import { parseIfTokens } from './locks.js';
import { readBody, send } from './http.js';
import { verifyDavPassword } from './config.js';
import { makeEntry } from './files.js';

const XML_CT = 'application/xml; charset=utf-8';
const DAV_ALLOW = 'OPTIONS, PROPFIND, PROPPATCH, MKCOL, GET, HEAD, PUT, DELETE, COPY, MOVE, LOCK, UNLOCK';
const MAX_XML_BODY = 512 * 1024;

const LIVE_PROPS = new Set([
  'displayname',
  'resourcetype',
  'getcontentlength',
  'getcontenttype',
  'getlastmodified',
  'creationdate',
  'getetag',
  'supportedlock',
  'lockdiscovery',
  'quota-used-bytes',
  'quota-available-bytes',
]);

function safeName(name) {
  const n = String(name || '');
  return /^[A-Za-z_][\w.-]*$/.test(n) ? n : 'prop';
}

function multistatusXml(inner) {
  return `<?xml version="1.0" encoding="utf-8"?>\n<D:multistatus xmlns:D="DAV:">${inner}</D:multistatus>`;
}

function pathHref(davPathValue) {
  return davPathValue === '/' ? '/dav/' : '/dav' + encodeDavPath(davPathValue);
}

function activelockXml(lock) {
  const secs = Math.max(1, Math.ceil((lock.expiresAt - Date.now()) / 1000));
  return (
    '<D:activelock>' +
    '<D:locktype><D:write/></D:locktype>' +
    '<D:lockscope><D:exclusive/></D:lockscope>' +
    `<D:depth>${lock.depth === 'infinity' ? 'infinity' : '0'}</D:depth>` +
    (lock.owner ? `<D:owner>${sanitizeOwnerXml(lock.owner)}</D:owner>` : '') +
    `<D:timeout>Second-${secs}</D:timeout>` +
    `<D:locktoken><D:href>${escapeXml(lock.token)}</D:href></D:locktoken>` +
    `<D:lockroot><D:href>${escapeXml(pathHref(lock.path))}</D:href></D:lockroot>` +
    '</D:activelock>'
  );
}

function lockdiscoveryXml(locks) {
  return `<D:lockdiscovery>${locks.map(activelockXml).join('')}</D:lockdiscovery>`;
}

function lockResponseXml(lock) {
  return `<?xml version="1.0" encoding="utf-8"?>\n<D:prop xmlns:D="DAV:">${lockdiscoveryXml([lock])}</D:prop>`;
}

function parseTimeoutHeader(header, maxSeconds) {
  const h = String(header || '').trim();
  if (!h) return Math.min(3600, maxSeconds);
  for (const part of h.split(',')) {
    const p = part.trim();
    const m = /^Second-(\d+)$/i.exec(p);
    if (m) return Math.max(5, Math.min(parseInt(m[1], 10), maxSeconds));
    if (/^Infinite$/i.test(p)) return maxSeconds;
  }
  return Math.min(3600, maxSeconds);
}

function parsePropfind(xml) {
  const text = String(xml || '').trim();
  if (!text) return { mode: 'allprop', props: [] };
  const roots = childrenOf(text);
  if (!roots.length) return { mode: 'allprop', props: [] };
  let allprop = false;
  let propname = false;
  const props = new Set();
  for (const child of childrenOf(roots[0].inner)) {
    const local = child.local.toLowerCase();
    if (local === 'allprop') allprop = true;
    else if (local === 'propname') propname = true;
    else if (local === 'include' || local === 'prop') {
      if (!child.selfClosing) for (const p of childrenOf(child.inner)) props.add(p.local);
    }
  }
  if (propname) return { mode: 'propname', props: [] };
  if (allprop) return { mode: 'allprop', props: [...props] };
  return { mode: 'prop', props: [...props] };
}

// Returns XML string, null (unsupported -> 404), or undefined (not a live property).
function liveProp(entry, name, ctx) {
  switch (name) {
    case 'displayname':
      return escapeXml(entry.name || '');
    case 'resourcetype':
      return entry.isDir ? '<D:collection/>' : '';
    case 'getcontentlength':
      return String(entry.isDir ? 0 : entry.size);
    case 'getcontenttype':
      return escapeXml(entry.isDir ? 'httpd/unix-directory' : entry.mime || 'application/octet-stream');
    case 'getlastmodified':
      return entry.mtime ? escapeXml(entry.mtime.toUTCString()) : null;
    case 'creationdate':
      return entry.mtime ? escapeXml(entry.mtime.toISOString()) : null;
    case 'getetag':
      return entry.isDir ? null : escapeXml(entry.etag);
    case 'supportedlock':
      return '<D:lockentry><D:lockscope><D:exclusive/></D:lockscope><D:locktype><D:write/></D:locktype></D:lockentry>';
    case 'lockdiscovery':
      return lockdiscoveryXml(ctx.locks.covering(entry.davPath));
    case 'quota-used-bytes':
      return ctx.quota && entry.isDir ? String(ctx.quota.used) : null;
    case 'quota-available-bytes':
      return ctx.quota && entry.isDir ? String(ctx.quota.free) : null;
    default:
      return undefined;
  }
}

function allPropNames(entry, ctx) {
  const names = ['displayname', 'resourcetype'];
  if (!entry.isDir) {
    names.push('getcontentlength', 'getcontenttype');
  }
  if (entry.mtime) names.push('getlastmodified', 'creationdate');
  if (!entry.isDir) names.push('getetag');
  names.push('supportedlock');
  if (ctx.locks.covering(entry.davPath).length) names.push('lockdiscovery');
  if (entry.davPath === '/' && ctx.quota) names.push('quota-used-bytes', 'quota-available-bytes');
  return names;
}

function entryResponseXml(entry, parsed, ctx) {
  const dead = ctx.props.get(entry.davPath);
  const found = [];
  const missing = [];

  if (parsed.mode === 'propname') {
    for (const n of ['displayname', 'resourcetype', 'getcontentlength', 'getcontenttype', 'getlastmodified', 'creationdate', 'getetag', 'supportedlock', 'lockdiscovery']) {
      found.push(`<D:${n}/>`);
    }
    if (entry.davPath === '/' && ctx.quota) found.push('<D:quota-used-bytes/>', '<D:quota-available-bytes/>');
    for (const n of Object.keys(dead)) found.push(`<D:${safeName(n)}/>`);
  } else if (parsed.mode === 'allprop') {
    const handled = new Set();
    for (const n of allPropNames(entry, ctx)) {
      handled.add(n);
      const value = liveProp(entry, n, ctx);
      if (value !== null && value !== undefined) found.push(`<D:${n}>${value}</D:${n}>`);
    }
    for (const raw of Object.values(dead)) found.push(raw);
    for (const n of parsed.props) {
      const lower = n.toLowerCase();
      if (handled.has(lower)) continue;
      handled.add(lower);
      if (LIVE_PROPS.has(lower)) {
        const value = liveProp(entry, lower, ctx);
        if (value !== null && value !== undefined) found.push(`<D:${lower}>${value}</D:${lower}>`);
        else missing.push(n);
      } else if (Object.prototype.hasOwnProperty.call(dead, n)) {
        found.push(dead[n]);
      } else {
        missing.push(n);
      }
    }
  } else {
    for (const n of parsed.props) {
      const lower = n.toLowerCase();
      if (LIVE_PROPS.has(lower)) {
        const value = liveProp(entry, lower, ctx);
        if (value === null || value === undefined) missing.push(n);
        else found.push(`<D:${lower}>${value}</D:${lower}>`);
      } else if (Object.prototype.hasOwnProperty.call(dead, n)) {
        found.push(dead[n]);
      } else {
        missing.push(n);
      }
    }
  }

  let xml = `<D:response><D:href>${escapeXml(hrefFor(entry.davPath, entry.isDir))}</D:href>`;
  xml += `<D:propstat><D:prop>${found.join('')}</D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat>`;
  if (missing.length) {
    xml += `<D:propstat><D:prop>${missing.map((n) => `<D:${safeName(n)}/>`).join('')}</D:prop><D:status>HTTP/1.1 404 Not Found</D:status></D:propstat>`;
  }
  xml += '</D:response>';
  return xml;
}

function authenticate(req, store) {
  const header = req.headers.authorization;
  if (!header || !/^Basic\s+/i.test(header)) return null;
  let decoded;
  try {
    decoded = Buffer.from(String(header).replace(/^Basic\s+/i, '').trim(), 'base64').toString('utf8');
  } catch {
    return null;
  }
  const idx = decoded.indexOf(':');
  if (idx === -1) return null;
  const user = decoded.slice(0, idx);
  const pass = decoded.slice(idx + 1);
  const auth = store.config.auth;
  if (user !== auth.user) return null;
  return verifyDavPassword(auth.hash, auth.user, pass, auth.davVerifier) ? user : null;
}

function parseDestination(header) {
  const raw = String(header || '').trim();
  if (!raw) throw new AppError(400, 'Falta el encabezado Destination.');
  let pathname;
  try {
    pathname = new URL(raw, 'http://dav.local').pathname;
  } catch {
    throw new AppError(400, 'El encabezado Destination no es válido.');
  }
  if (pathname === '/dav') pathname = '/dav/';
  if (!pathname.startsWith('/dav/')) throw new AppError(403, 'El destino debe estar dentro de /dav/.');
  let segments;
  try {
    segments = decodeSegments(pathname.slice(4));
  } catch {
    throw new AppError(400, 'El encabezado Destination no es válido.');
  }
  return toDavPath(segments);
}

export function createDavHandler(ctx) {
  const unauthorized = (res) =>
    send(res, 401, 'Autenticación requerida.\n', {
      'Content-Type': 'text/plain; charset=utf-8',
      'WWW-Authenticate': 'Basic realm="TeraBox WebDAV", charset="UTF-8"',
    });

  return async function handleDav(req, res) {
    const started = Date.now();
    const method = (req.method || 'GET').toUpperCase();
    const rawUrlPath = (req.url || '/').split('?')[0];
    let logPath = rawUrlPath;
    let logMessage = '';
    let counted = false;

    try {
      if (!authenticate(req, ctx.store)) {
        logMessage = 'Credenciales requeridas';
        unauthorized(res);
        return;
      }

      const rest = rawUrlPath === '/dav' ? '' : rawUrlPath.slice(4);
      const segments = decodeSegments(rest);
      const path = toDavPath(segments);
      logPath = path;
      const tokens = parseIfTokens(req.headers.if);

      switch (method) {
        case 'OPTIONS': {
          res.writeHead(200, {
            DAV: '1, 2, 3',
            Allow: DAV_ALLOW,
            'MS-Author-Via': 'DAV',
            'Accept-Ranges': 'bytes',
            'Content-Length': 0,
          });
          res.end();
          return;
        }
        case 'PROPFIND': {
          const depthRaw = String(req.headers.depth ?? 'infinity').trim().toLowerCase();
          const depth = depthRaw === '0' ? '0' : depthRaw === '1' ? '1' : depthRaw === 'infinity' ? 'infinity' : null;
          if (!depth) throw new AppError(400, 'Profundidad PROPFIND no válida (usa 0, 1 o infinity).');
          const bodyBuf = await readBody(req, MAX_XML_BODY);
          const parsed = parsePropfind(bodyBuf.toString('utf8'));
          const selfInfo = await ctx.files.stat(path);
          if (!selfInfo) throw new AppError(404, 'El recurso no existe.');
          const resources = [selfInfo];
          if (selfInfo.isDir && depth !== '0') {
            if (depth === '1') {
              for (const kid of await ctx.files.list(path)) {
                if (kid.davPath !== path) resources.push(kid);
              }
            } else {
              const seen = new Set([path]);
              const baseLen = segmentsOf(path).length;
              for (const kid of await ctx.files.listRecursive(path)) {
                const kidSegs = segmentsOf(kid.davPath);
                for (let i = baseLen + 1; i < kidSegs.length; i++) {
                  const anc = '/' + kidSegs.slice(0, i).join('/');
                  if (!seen.has(anc)) {
                    seen.add(anc);
                    resources.push(makeEntry(anc, { isDir: true, size: 0, mtime: null }));
                  }
                }
                if (!seen.has(kid.davPath)) {
                  seen.add(kid.davPath);
                  resources.push(kid);
                }
              }
            }
          }
          const quota = resources.some((r) => r.davPath === '/') ? await ctx.files.getQuota() : null;
          const propCtx = { props: ctx.props, locks: ctx.locks, quota };
          const inner = resources.map((r) => entryResponseXml(r, parsed, propCtx)).join('');
          send(res, 207, multistatusXml(inner), { 'Content-Type': XML_CT, DAV: '1, 2, 3' });
          return;
        }
        case 'PROPPATCH': {
          const entry = await ctx.files.stat(path);
          if (!entry) throw new AppError(404, 'El recurso no existe.');
          const conflict = ctx.locks.conflictFor(path, tokens);
          if (conflict) throw new AppError(423, 'El recurso está bloqueado por otro cliente.');
          const bodyText = (await readBody(req, MAX_XML_BODY)).toString('utf8');
          const rootEl = childrenOf(bodyText)[0];
          if (!rootEl) throw new AppError(400, 'Cuerpo PROPPATCH no válido.');
          const applied = [];
          const forbidden = [];
          for (const action of childrenOf(rootEl.inner)) {
            const op = action.local.toLowerCase();
            if (op !== 'set' && op !== 'remove') continue;
            const propEl = childrenOf(action.inner).find((c) => c.local.toLowerCase() === 'prop');
            if (!propEl) continue;
            for (const prop of childrenOf(propEl.inner)) {
              const name = prop.local;
              if (LIVE_PROPS.has(name.toLowerCase())) {
                if (!forbidden.includes(name)) forbidden.push(name);
                continue;
              }
              if (op === 'set') ctx.props.set(path, name, prop.raw);
              else ctx.props.remove(path, name);
              if (!applied.includes(name)) applied.push(name);
            }
          }
          if (!applied.length && !forbidden.length) throw new AppError(400, 'Cuerpo PROPPATCH no válido.');
          let xml = `<D:response><D:href>${escapeXml(hrefFor(entry.davPath, entry.isDir))}</D:href>`;
          if (applied.length) {
            xml += `<D:propstat><D:prop>${applied.map((n) => `<D:${safeName(n)}/>`).join('')}</D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat>`;
          }
          if (forbidden.length) {
            xml += `<D:propstat><D:prop>${forbidden.map((n) => `<D:${safeName(n)}/>`).join('')}</D:prop><D:status>HTTP/1.1 403 Forbidden</D:status></D:propstat>`;
          }
          xml += '</D:response>';
          send(res, 207, multistatusXml(xml), { 'Content-Type': XML_CT });
          return;
        }
        case 'MKCOL': {
          const hasBody = Number(req.headers['content-length'] || 0) > 0 || !!req.headers['transfer-encoding'];
          if (hasBody) {
            req.resume();
            throw new AppError(415, 'MKCOL no admite cuerpo en este servidor.');
          }
          if (path === '/') throw new AppError(405, 'La raíz ya existe.', { headers: { Allow: DAV_ALLOW } });
          const existing = await ctx.files.stat(path);
          if (existing) throw new AppError(405, 'El recurso ya existe.', { headers: { Allow: DAV_ALLOW } });
          const parent = await ctx.files.stat(parentDav(path));
          if (!parent || !parent.isDir) throw new AppError(409, 'La carpeta contenedora no existe.');
          const conflict = ctx.locks.conflictFor(path, tokens, { lockParent: true });
          if (conflict) throw new AppError(423, 'La carpeta contenedora está bloqueada.');
          await ctx.files.mkdir(path);
          res.writeHead(201, { 'Content-Length': 0 });
          res.end();
          return;
        }
        case 'GET':
        case 'HEAD': {
          await ctx.files.serveFile(req, res, path, { head: method === 'HEAD' });
          return;
        }
        case 'PUT': {
          if (path === '/') throw new AppError(405, 'No se puede reemplazar la raíz.', { headers: { Allow: DAV_ALLOW } });
          if (req.headers['content-range']) {
            req.resume();
            throw new AppError(400, 'No se admiten subidas parciales (Content-Range).');
          }
          const existing = await ctx.files.stat(path);
          if (existing && existing.isDir) {
            req.resume();
            throw new AppError(405, 'Ya existe una carpeta con ese nombre.', { headers: { Allow: DAV_ALLOW } });
          }
          const parent = await ctx.files.stat(parentDav(path));
          if (!parent || !parent.isDir) {
            req.resume();
            throw new AppError(409, 'La carpeta contenedora no existe.');
          }
          const conflict = ctx.locks.conflictFor(path, tokens, { lockParent: !existing });
          if (conflict) {
            req.resume();
            throw new AppError(423, 'El recurso está bloqueado por otro cliente.');
          }
          const result = await ctx.files.uploadFromRequest(req, path);
          res.writeHead(result.existed ? 204 : 201, { 'Content-Length': 0 });
          res.end();
          return;
        }
        case 'DELETE': {
          if (path === '/') throw new AppError(403, 'No se puede borrar la raíz.');
          const entry = await ctx.files.stat(path);
          if (!entry) throw new AppError(404, 'El recurso no existe.');
          const conflict = ctx.locks.conflictFor(path, tokens, { lockParent: true, checkDescendants: entry.isDir });
          if (conflict) throw new AppError(423, 'El recurso está bloqueado por otro cliente.');
          await ctx.files.deleteResource(entry, path);
          res.writeHead(204, { 'Content-Length': 0 });
          res.end();
          return;
        }
        case 'COPY':
        case 'MOVE': {
          const destPath = parseDestination(req.headers.destination);
          if (destPath === '/') throw new AppError(403, 'No se puede usar la raíz como destino.');
          const src = await ctx.files.stat(path);
          if (!src) throw new AppError(404, 'El recurso de origen no existe.');
          if (destPath === path) throw new AppError(403, 'El origen y el destino son iguales.');
          if (src.isDir && isDescendantDav(destPath, path)) {
            throw new AppError(403, 'No se puede mover ni copiar una carpeta dentro de sí misma.');
          }
          let depth = 'infinity';
          if (method === 'COPY') {
            depth = String(req.headers.depth ?? 'infinity').trim().toLowerCase();
            if (!['0', 'infinity'].includes(depth)) throw new AppError(400, 'Profundidad COPY no válida (usa 0 o infinity).');
          }
          const overwrite = String(req.headers.overwrite ?? 'T').trim().toUpperCase() !== 'F';
          const dest = await ctx.files.stat(destPath);
          if (dest && !overwrite) throw new AppError(412, 'El destino ya existe y Overwrite es F.');
          let conflict = ctx.locks.conflictFor(destPath, tokens, { lockParent: true, checkDescendants: !!dest && dest.isDir });
          if (conflict) throw new AppError(423, 'El destino está bloqueado por otro cliente.');
          if (method === 'MOVE') {
            conflict = ctx.locks.conflictFor(path, tokens, { lockParent: true, checkDescendants: src.isDir });
            if (conflict) throw new AppError(423, 'El recurso de origen está bloqueado por otro cliente.');
          }
          const dstParent = await ctx.files.stat(parentDav(destPath));
          if (!dstParent || !dstParent.isDir) throw new AppError(409, 'La carpeta de destino no existe.');
          if (dest) await ctx.files.deleteResource(dest, destPath);
          if (method === 'MOVE') {
            await ctx.files.moveResource(src, path, destPath);
            logMessage = `Movido a ${destPath}`;
          } else {
            if (src.isDir && depth === '0') await ctx.files.mkdir(destPath);
            else await ctx.files.copyResource(src, path, destPath);
            logMessage = `Copiado a ${destPath}`;
          }
          ctx.files.invalidateQuota();
          res.writeHead(dest ? 204 : 201, { 'Content-Length': 0 });
          res.end();
          return;
        }
        case 'LOCK': {
          const entry = await ctx.files.stat(path);
          if (!entry) throw new AppError(404, 'No se puede bloquear un recurso que no existe.');
          const bodyText = (await readBody(req, MAX_XML_BODY)).toString('utf8').trim();
          const timeoutSec = parseTimeoutHeader(req.headers.timeout, ctx.maxLockSec);
          const refreshWith = (token) => {
            const lock = ctx.locks.byToken(token);
            if (!lock || lock.path !== path) return false;
            ctx.locks.refresh(lock.token, timeoutSec);
            send(res, 200, lockResponseXml(lock), { 'Content-Type': XML_CT });
            return true;
          };
          if (!bodyText) {
            let refreshed = false;
            for (const t of tokens) {
              if (refreshWith(t)) {
                refreshed = true;
                break;
              }
            }
            if (!refreshed) throw new AppError(412, 'El token de bloqueo no es válido o el bloqueo expiró.');
            return;
          }
          const rootEl = childrenOf(bodyText)[0];
          if (!rootEl || rootEl.local.toLowerCase() !== 'lockinfo') throw new AppError(400, 'Cuerpo LOCK no válido.');
          let shared = false;
          let owner = '';
          for (const child of childrenOf(rootEl.inner)) {
            const local = child.local.toLowerCase();
            if (local === 'lockscope') {
              if (/shared/i.test(child.inner)) shared = true;
            } else if (local === 'owner') {
              owner = sanitizeOwnerXml(child.inner);
            }
          }
          if (shared) throw new AppError(400, 'Solo se admiten bloqueos exclusivos.');
          const depthHeader = String(req.headers.depth ?? 'infinity').trim().toLowerCase();
          if (!['0', 'infinity'].includes(depthHeader)) throw new AppError(400, 'Profundidad LOCK no válida (usa 0 o infinity).');
          for (const t of tokens) {
            if (refreshWith(t)) return;
          }
          if (ctx.locks.conflicts(path, depthHeader).length) {
            throw new AppError(423, 'El recurso ya tiene un bloqueo activo de otro cliente.');
          }
          const lock = ctx.locks.create({ path, depth: depthHeader, owner, timeoutSec });
          send(res, 200, lockResponseXml(lock), { 'Content-Type': XML_CT, 'Lock-Token': `<${lock.token}>` });
          return;
        }
        case 'UNLOCK': {
          const token = String(req.headers['lock-token'] || '').trim().replace(/^<+/, '').replace(/>+$/, '');
          if (!token) throw new AppError(400, 'Falta el encabezado Lock-Token.');
          const lock = ctx.locks.byToken(token);
          if (!lock || lock.path !== path) throw new AppError(409, 'No hay ningún bloqueo con ese token en este recurso.');
          ctx.locks.remove(token);
          res.writeHead(204, { 'Content-Length': 0 });
          res.end();
          return;
        }
        default: {
          req.resume();
          throw new AppError(405, 'Método no admitido en este recurso.', { headers: { Allow: DAV_ALLOW } });
        }
      }
    } catch (err) {
      const ae = toAppError(err);
      logMessage = ae.status >= 500 ? ae.message : logMessage || ae.message;
      if (!res.headersSent) {
        send(res, ae.status, `${ae.message}\n`, { 'Content-Type': 'text/plain; charset=utf-8', ...ae.headers });
      } else if (!res.destroyed) {
        res.destroy();
      }
    } finally {
      if (!counted) {
        counted = true;
        const status = res.statusCode || 0;
        const ms = Date.now() - started;
        ctx.logs.count({ source: 'dav', method, status });
        ctx.logs.add({
          level: status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info',
          source: 'dav',
          method,
          path: logPath,
          status,
          ms,
          message: logMessage,
        });
      }
    }
  };
}

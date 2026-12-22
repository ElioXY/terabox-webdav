// Inicio de sesión en TeraBox con código QR.
// Mismo flujo que bin/terabox-login de mill-master/rclone-terabox (licencia MIT),
// reescrito en Node sin dependencias: pide el QR a la página de acceso de TeraBox,
// espera a que se escanee y confirme en la app, y guarda la cookie ndus en config.json.

import { randomBytes } from 'node:crypto';
import { AppError } from './errors.js';
import { ALLOWED_DOMAINS } from './config.js';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36';
const LOGIN_PAGE = 'https://www.1024terabox.com/ai/index';
const TIMEOUT_MS = 180 * 1000;
const PENDING_CODE = 39;
const STEP_WAITING_FOR_SCAN = 0;
const STEP_WAITING_FOR_CONFIRM = 1;
const MAX_SESSIONS = 20;
const REQUEST_TIMEOUT_MS = 35 * 1000;
const PROBE_TIMEOUT_MS = 15 * 1000;

function storeCookies(jar, res) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  for (const raw of list) {
    const pair = String(raw).split(';')[0];
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const name = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    if (!name) continue;
    if (value) jar.set(name, value);
    else jar.delete(name);
  }
}

function cookieHeader(jar) {
  return [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
}

async function request(fetchImpl, url, options) {
  try {
    return await fetchImpl(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (err) {
    const timedOut = err && (err.name === 'TimeoutError' || err.name === 'AbortError');
    throw new AppError(
      502,
      timedOut
        ? 'TeraBox tardó demasiado en responder. Inténtalo de nuevo.'
        : 'No se pudo contactar con TeraBox para iniciar sesión con QR. Revisa la conexión del servidor e inténtalo de nuevo.'
    );
  }
}

async function postJson(fetchImpl, session, path, fields) {
  const res = await request(fetchImpl, `${session.origin}${path}?t=${Date.now()}`, {
    method: 'POST',
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'en-US,en;q=0.9',
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'Origin': session.origin,
      'Referer': session.pageUrl,
      'X-Requested-With': 'XMLHttpRequest',
      'Cookie': cookieHeader(session.jar),
    },
    body: new URLSearchParams(fields).toString(),
  });
  storeCookies(session.jar, res);
  let text;
  try {
    text = await res.text();
  } catch {
    throw new AppError(502, 'No se pudo leer la respuesta de TeraBox.');
  }
  if (!res.ok) throw new AppError(502, `TeraBox respondió ${res.status} al iniciar sesión con QR. Inténtalo de nuevo.`);
  let reply;
  try {
    reply = JSON.parse(text);
  } catch {
    reply = null;
  }
  if (!reply || typeof reply !== 'object' || Array.isArray(reply)) {
    throw new AppError(502, 'TeraBox devolvió una respuesta no válida al iniciar sesión con QR.');
  }
  return reply;
}

function replyCode(reply) {
  return reply.code !== undefined && reply.code !== null ? reply.code : reply.errno;
}

function replyMessage(reply) {
  const raw = reply && (reply.msg || reply.message || reply.show_msg || reply.errmsg);
  if (!raw) return '';
  const msg = String(raw).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
  return msg ? `: ${msg}` : '';
}

function normalizeQrDataUrl(raw) {
  const value = String(raw || '').trim();
  const match = /^data:image\/png;base64,([A-Za-z0-9+/=\s]+)$/i.exec(value);
  if (!match) throw new AppError(502, 'TeraBox devolvió un código QR no válido.');
  const b64 = match[1].replace(/\s+/g, '');
  const png = Buffer.from(b64, 'base64');
  if (png.length < 8 || png[0] !== 0x89 || png[1] !== 0x50 || png[2] !== 0x4e || png[3] !== 0x47) {
    throw new AppError(502, 'TeraBox devolvió un código QR no válido.');
  }
  return `data:image/png;base64,${b64}`;
}

function progress(session) {
  return session.state.step === STEP_WAITING_FOR_CONFIRM
    ? { status: 'scanned', expiresAt: session.expiresAt }
    : { status: 'pending', expiresAt: session.expiresAt };
}

export function createQrLoginManager(
  ctx,
  { fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS, loginPage = LOGIN_PAGE, probeTimeoutMs = PROBE_TIMEOUT_MS } = {}
) {
  const sessions = new Map();

  function doneResult(session) {
    const result = session.probeResult || {};
    const fallback = ctx.store.config.remote.domain;
    return {
      status: 'done',
      user: session.username,
      connected: !!result.connected,
      domain: result.domain || fallback,
      previousDomain: result.previousDomain || result.domain || fallback,
      domainChanged: !!result.domainChanged,
    };
  }

  // Prueba el dominio actual y, si no conecta, los demás de TeraBox. Guarda el
  // primero que funcione; si ninguno responde, deja el dominio original.
  async function probeDomains(original) {
    const candidates = [original, ...ALLOWED_DOMAINS.filter((d) => d !== original)];
    let last = null;
    for (const domain of candidates) {
      if (domain !== original) ctx.store.updateRemote({ domain });
      ctx.files.invalidateQuota();
      const connection = await ctx.files.connectionStatus({ force: true, timeoutMs: probeTimeoutMs });
      last = connection;
      if (connection && connection.ok) {
        return { connected: true, domain, previousDomain: original, domainChanged: domain !== original, connection };
      }
    }
    if (ctx.store.config.remote.domain !== original) {
      try {
        ctx.store.updateRemote({ domain: original });
      } catch {
        /* conservar el último dominio probado si falla la escritura */
      }
    }
    const finalDomain = ctx.store.config.remote.domain;
    return {
      connected: false,
      domain: finalDomain,
      previousDomain: original,
      domainChanged: finalDomain !== original,
      connection: last,
    };
  }

  function finishProbe(session, result) {
    session.probeResult = result;
    session.status = 'done';
    const who = session.username ? ` como ${session.username}` : '';
    if (!result.connected) {
      ctx.logs.add({
        level: 'warn',
        source: 'panel',
        method: 'POST',
        path: '/api/config/qr',
        status: 502,
        message: `Sesión de TeraBox iniciada con código QR${who}, pero ningún dominio conecta`,
      });
      return;
    }
    const changed = result.domainChanged ? `; dominio cambiado a ${result.domain} porque el anterior no conectaba` : '';
    ctx.logs.add({
      level: 'info',
      source: 'panel',
      method: 'POST',
      path: '/api/config/qr',
      status: 200,
      message: `Sesión de TeraBox iniciada con código QR${who}${changed}`,
    });
  }

  function prune() {
    const now = Date.now();
    for (const [key, session] of sessions) {
      if (now > session.expiresAt + 5 * 60 * 1000) sessions.delete(key);
    }
    while (sessions.size >= MAX_SESSIONS) {
      const oldest = sessions.keys().next().value;
      if (oldest === undefined) break;
      sessions.delete(oldest);
    }
  }

  async function start() {
    prune();
    const res = await request(fetchImpl, loginPage, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
    });
    const jar = new Map();
    storeCookies(jar, res);
    let html;
    try {
      html = await res.text();
    } catch {
      throw new AppError(502, 'No se pudo leer la página de inicio de sesión de TeraBox.');
    }
    if (!res.ok) throw new AppError(502, `TeraBox respondió ${res.status} al abrir la página de inicio de sesión.`);

    const pageUrl = res.url || loginPage;
    let origin;
    try {
      origin = new URL(pageUrl).origin;
    } catch {
      origin = new URL(loginPage).origin;
    }
    const browserid = jar.get('browserid');
    const tokenMatch = /"pcftoken":"([^"]+)"/.exec(html);
    if (!browserid || !tokenMatch) {
      throw new AppError(502, 'La página de inicio de sesión de TeraBox no devolvió los datos necesarios. Inténtalo de nuevo más tarde.');
    }

    const session = { origin, pageUrl, jar };
    const form = {
      browserid,
      client: 'web',
      clientfrom: 'h5',
      lang: 'en',
      pass_version: '2.8',
      pcftoken: tokenMatch[1],
    };
    const reply = await postJson(fetchImpl, session, '/passport/qrcode/get', form);
    const code = replyCode(reply);
    const data = reply.data && typeof reply.data === 'object' ? reply.data : {};
    if (Number(code) !== 0 || !('uuid' in data) || !('seq' in data) || !data.qrcode) {
      throw new AppError(502, `TeraBox no pudo generar el código QR${replyMessage(reply)}. Inténtalo de nuevo.`);
    }
    const qr = normalizeQrDataUrl(data.qrcode);

    const now = Date.now();
    const id = randomBytes(16).toString('hex');
    const qrSession = {
      id,
      jar,
      origin,
      pageUrl,
      state: {
        ...form,
        reg_source: 'web',
        seq: String(data.seq),
        uuid: String(data.uuid),
        step: STEP_WAITING_FOR_SCAN,
      },
      createdAt: now,
      expiresAt: now + timeoutMs,
      status: 'pending',
      busy: false,
      username: '',
      error: '',
    };
    sessions.set(id, qrSession);
    return { id, qr, expiresAt: qrSession.expiresAt };
  }

  async function poll(id) {
    const session = sessions.get(id);
    if (!session) throw new AppError(404, 'El código QR ya no es válido. Genera uno nuevo.');
    if (session.status === 'done') return doneResult(session);
    if (session.status === 'error') return { status: 'error', message: session.error };
    if (session.status === 'connecting') return { status: 'connecting', user: session.username };
    if (session.status === 'expired' || Date.now() > session.expiresAt) {
      session.status = 'expired';
      return { status: 'expired', message: 'El código QR caducó. Genera uno nuevo.' };
    }
    if (session.busy) return progress(session);

    session.busy = true;
    try {
      const reply = await postJson(fetchImpl, session, '/passport/qrcode/login', session.state);
      if (sessions.get(id) !== session) return { status: 'cancelled' };
      const code = replyCode(reply);
      const data = reply.data && typeof reply.data === 'object' ? reply.data : {};

      if (Number(code) === 0) {
        for (const key of ['v', 'vcode']) {
          const value = reply[key] || data[key];
          if (value) session.state[key] = value;
        }
        const ndus = String(data.ndus || session.jar.get('ndus') || '').trim();
        if (ndus) {
          try {
            ctx.store.updateRemote({ cookie: ndus });
          } catch {
            session.status = 'error';
            session.error = 'TeraBox devolvió una sesión no válida. Genera otro código e inténtalo de nuevo.';
            return { status: 'error', message: session.error };
          }
          ctx.files.invalidateQuota();
          session.username = String(data.uname || '').trim().slice(0, 80);
          session.status = 'connecting';
          const originalDomain = String(ctx.store.config.remote.domain);
          // La prueba de dominios sigue en segundo plano; el panel consulta su resultado.
          probeDomains(originalDomain).then(
            (result) => finishProbe(session, result),
            (err) =>
              finishProbe(session, {
                connected: false,
                domain: ctx.store.config.remote.domain,
                previousDomain: originalDomain,
                domainChanged: false,
                connection: { ok: false, error: err && err.message ? err.message : 'No se pudo probar la conexión.' },
              })
          );
          return { status: 'connecting', user: session.username };
        }
        if (session.state.step === STEP_WAITING_FOR_SCAN) session.state.step = STEP_WAITING_FOR_CONFIRM;
      } else if (Number(code) !== PENDING_CODE) {
        session.status = 'error';
        session.error = `TeraBox rechazó el inicio de sesión${replyMessage(reply)}. Genera otro código e inténtalo de nuevo.`;
        ctx.logs.add({ level: 'warn', source: 'panel', method: 'POST', path: '/api/config/qr', status: 502, message: session.error });
        return { status: 'error', message: session.error };
      }

      return progress(session);
    } finally {
      session.busy = false;
    }
  }

  function cancel(id) {
    sessions.delete(id);
  }

  return { start, poll, cancel };
}

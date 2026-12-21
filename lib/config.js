// Persistent configuration, password hashing, sessions and rclone.conf generation.

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { AppError } from './errors.js';
import { normalizeRootInput } from './paths.js';

export const DEFAULT_DOMAIN = 'https://www.terabox.com';
export const ALLOWED_DOMAINS = [
  'https://www.terabox.com',
  'https://terabox.com',
  'https://www.nephobox.com',
  'https://www.1024terabox.com',
  'https://www.4funbox.com',
  'https://www.mirrobox.com',
  'https://www.tibibox.com',
];
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_COOKIE = 'tbx_session';
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export function hashPassword(password, saltHex) {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : randomBytes(16);
  const hash = scryptSync(String(password), salt, 32, SCRYPT_OPTS);
  return { salt: salt.toString('hex'), hash: hash.toString('hex') };
}

export function verifyPassword(password, saltHex, hashHex) {
  try {
    const expected = Buffer.from(hashHex, 'hex');
    const actual = Buffer.from(hashPassword(password, saltHex).hash, 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

// Fast verifier for HTTP Basic auth, derived from the scrypt hash so no plaintext is stored.
export function makeDavVerifier(hashHex, user, password) {
  return createHmac('sha256', Buffer.from(hashHex, 'hex')).update(`tbx-dav-v1:${user}:${password}`).digest('hex');
}

export function verifyDavPassword(hashHex, user, password, verifierHex) {
  try {
    const expected = Buffer.from(verifierHex, 'hex');
    const actual = Buffer.from(makeDavVerifier(hashHex, user, password), 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

// Accept either a bare ndus value or a full cookie string copied from the browser.
export function normalizeCookie(raw) {
  const cleaned = String(raw ?? '')
    .replace(/[\r\n\t]/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim();
  if (!cleaned) return '';
  if (/(?:^|;\s*)ndus=/.test(cleaned)) return cleaned.replace(/\s*;\s*/g, '; ');
  return `ndus=${cleaned}; lang=en`;
}

export function cookieHint(cookie) {
  if (!cookie) return '';
  const value = cookie.replace(/^.*?ndus=/s, '').split(';')[0];
  return value.length <= 4 ? '••••' : '••••' + value.slice(-4);
}

export function normalizeDomain(raw) {
  const value = String(raw ?? '').trim().replace(/\/+$/, '');
  if (!ALLOWED_DOMAINS.includes(value)) {
    throw new AppError(400, 'Dominio de TeraBox no admitido. Elige uno de la lista.');
  }
  return value;
}

export function normalizePublicUrl(raw) {
  const value = String(raw ?? '').trim().replace(/\/+$/, '');
  if (!value || value.length > 200 || !/^https?:\/\/[^\s/]+(?::\d+)?(?:\/[^\s]*)?$/i.test(value)) {
    throw new AppError(400, 'La URL pública no es válida. Ejemplo: https://vps.elioxy.us');
  }
  return value;
}

function sanitizeRemoteName(name) {
  const n = String(name || '').trim();
  return /^[A-Za-z0-9_ -]{1,32}$/.test(n) ? n : 'terabox';
}

function atomicWrite(file, content, mode = 0o600) {
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, content, { mode });
  try {
    fs.chmodSync(tmp, mode);
  } catch {
    /* ignore */
  }
  fs.renameSync(tmp, file);
}

export class Store {
  constructor({ dataDir, env = process.env }) {
    this.env = env;
    this.dataDir = dataDir;
    this.tmpDir = path.join(dataDir, 'tmp');
    this.configPath = path.join(dataDir, 'config.json');
    this.rcloneConfigPath = path.join(dataDir, 'rclone.conf');
    this.propsPath = path.join(dataDir, 'props.json');
    this.generatedPassword = null;

    fs.mkdirSync(this.tmpDir, { recursive: true, mode: 0o700 });
    // Limpia restos de subidas temporales de una ejecución anterior.
    try {
      for (const name of fs.readdirSync(this.tmpDir)) {
        fs.rmSync(path.join(this.tmpDir, name), { recursive: true, force: true });
      }
    } catch {
      /* ignore */
    }

    this.config = this.#loadOrCreate();
    this.#persistConfig();
    this.writeRcloneConfig();
  }

  #loadOrCreate() {
    const env = this.env;
    let cfg = {};
    if (fs.existsSync(this.configPath)) {
      try {
        cfg = JSON.parse(fs.readFileSync(this.configPath, 'utf8'));
      } catch (err) {
        throw new Error(`No se pudo leer ${this.configPath}: ${err.message}`);
      }
      if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) cfg = {};
    }

    if (!cfg.sessionSecret) cfg.sessionSecret = randomBytes(32).toString('hex');

    if (!cfg.auth || !cfg.auth.hash || !cfg.auth.salt || !cfg.auth.davVerifier || !cfg.auth.user) {
      const user = String(env.AUTH_USER || 'admin').trim() || 'admin';
      let password = typeof env.AUTH_PASS === 'string' && env.AUTH_PASS !== '' ? env.AUTH_PASS : '';
      if (!password) {
        password = randomBytes(12).toString('base64url');
        this.generatedPassword = password;
      }
      cfg.auth = this.#buildAuth(null, { user, password, sessionVersion: 1 });
    }
    if (!Number.isInteger(cfg.auth.sessionVersion) || cfg.auth.sessionVersion < 1) cfg.auth.sessionVersion = 1;

    const savedRemote = cfg.remote && typeof cfg.remote === 'object' ? cfg.remote : {};
    cfg.remote = {
      name: sanitizeRemoteName(env.RCLONE_REMOTE || savedRemote.name || 'terabox'),
      cookie: typeof savedRemote.cookie === 'string' ? savedRemote.cookie : '',
      root: typeof savedRemote.root === 'string' ? savedRemote.root : '',
      domain: ALLOWED_DOMAINS.includes(savedRemote.domain) ? savedRemote.domain : DEFAULT_DOMAIN,
      deletePermanently: !!savedRemote.deletePermanently,
      uploadThreads:
        Number.isInteger(savedRemote.uploadThreads) && savedRemote.uploadThreads >= 1 && savedRemote.uploadThreads <= 16
          ? savedRemote.uploadThreads
          : 5,
    };

    const savedUrl = cfg.site && typeof cfg.site.publicUrl === 'string' ? cfg.site.publicUrl : '';
    let publicUrl = savedUrl || env.PUBLIC_URL || `http://localhost:${env.PORT || 3000}`;
    try {
      publicUrl = normalizePublicUrl(publicUrl);
    } catch {
      publicUrl = normalizePublicUrl(`http://localhost:${env.PORT || 3000}`);
    }
    cfg.site = { publicUrl };

    return cfg;
  }

  #buildAuth(prev, { user, password, sessionVersion }) {
    const { salt, hash } = hashPassword(password);
    return {
      user,
      salt,
      hash,
      davVerifier: makeDavVerifier(hash, user, password),
      sessionVersion: sessionVersion ?? prev?.sessionVersion ?? 1,
    };
  }

  #persistConfig() {
    atomicWrite(this.configPath, JSON.stringify(this.config, null, 2) + '\n', 0o600);
  }

  // Regenera data/rclone.conf con el remoto de TeraBox actual.
  writeRcloneConfig() {
    const r = this.config.remote;
    const lines = [
      '# Archivo generado por terabox-webdav. Cambia los ajustes desde el panel de control.',
      `[${r.name}]`,
      'type = terabox',
      `cookie = ${r.cookie}`,
      `delete_permanently = ${r.deletePermanently ? 'true' : 'false'}`,
      `domain = ${r.domain}`,
      `upload_threads = ${r.uploadThreads}`,
      '',
    ];
    atomicWrite(this.rcloneConfigPath, lines.join('\n'), 0o600);
  }

  webdavUrl() {
    return `${this.config.site.publicUrl}/dav/`;
  }

  publicRemote() {
    const r = this.config.remote;
    return {
      name: r.name,
      root: r.root,
      domain: r.domain,
      deletePermanently: r.deletePermanently,
      uploadThreads: r.uploadThreads,
      hasCookie: !!r.cookie,
      cookieHint: cookieHint(r.cookie),
    };
  }

  updateRemote(patch = {}) {
    const next = { ...this.config.remote };

    if (patch.cookie !== undefined && patch.cookie !== null && String(patch.cookie).trim() !== '') {
      const cookie = normalizeCookie(patch.cookie);
      const ndus = /(?:^|;\s*)ndus=([^;]*)/.exec(cookie);
      const ndusValue = ndus ? ndus[1].trim() : '';
      if (cookie.length > 8192 || !ndusValue || /\s/.test(ndusValue) || ndusValue.length > 4096) {
        throw new AppError(400, 'La cookie no parece válida. Debe contener el valor de "ndus" o la cadena completa de cookies de TeraBox.');
      }
      next.cookie = cookie;
    }
    if ('root' in patch) next.root = normalizeRootInput(patch.root);
    if ('domain' in patch) next.domain = normalizeDomain(patch.domain);
    if ('deletePermanently' in patch) next.deletePermanently = !!patch.deletePermanently;
    if ('uploadThreads' in patch) {
      const n = Number(patch.uploadThreads);
      if (!Number.isInteger(n) || n < 1 || n > 16) throw new AppError(400, 'Los hilos de subida deben ser un número entero entre 1 y 16.');
      next.uploadThreads = n;
    }

    this.config.remote = next;
    this.#persistConfig();
    this.writeRcloneConfig();
    return this.publicRemote();
  }

  updateSite({ publicUrl }) {
    this.config.site.publicUrl = normalizePublicUrl(publicUrl);
    this.#persistConfig();
    return this.config.site.publicUrl;
  }

  updateAuth({ user, password }) {
    const prev = this.config.auth;
    this.config.auth = this.#buildAuth(prev, {
      user,
      password,
      sessionVersion: (prev.sessionVersion || 1) + 1,
    });
    this.#persistConfig();
  }
}

export function createSessionToken(store, user) {
  const payload = Buffer.from(
    JSON.stringify({ u: user, sv: store.config.auth.sessionVersion, exp: Date.now() + SESSION_TTL_MS })
  ).toString('base64url');
  const sig = createHmac('sha256', Buffer.from(store.config.sessionSecret, 'hex')).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(store, token) {
  if (!token || typeof token !== 'string') return null;
  const idx = token.lastIndexOf('.');
  if (idx <= 0) return null;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = createHmac('sha256', Buffer.from(store.config.sessionSecret, 'hex')).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || typeof data !== 'object') return null;
    if (!Number.isFinite(data.exp) || data.exp < Date.now()) return null;
    if (data.sv !== store.config.auth.sessionVersion) return null;
    if (data.u !== store.config.auth.user) return null;
    return data;
  } catch {
    return null;
  }
}

export { SESSION_COOKIE };

#!/usr/bin/env node
// terabox-webdav: servidor WebDAV para TeraBox (vía rclone) con panel de control.
// Sin dependencias npm. Arranque: node server.js

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Store } from './lib/config.js';
import { Rclone } from './lib/rclone.js';
import { PropsStore } from './lib/props.js';
import { LockManager } from './lib/locks.js';
import { LogBus } from './lib/logbus.js';
import { FileService } from './lib/files.js';
import { createDavHandler } from './lib/dav.js';
import { createApiHandler } from './lib/api.js';
import { MIME, SECURITY_HEADERS, CSP, send, sendText } from './lib/http.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));

// Carga sencilla de .env (sin sobrescribir variables ya definidas en el entorno).
function loadDotEnv(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return;
  }
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(trimmed);
    if (!m) continue;
    let value = m[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}
loadDotEnv(path.join(__dirname, '.env'));

const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_LOCK_SEC = parseInt(process.env.MAX_LOCK_SECONDS || '86400', 10) || 86400;
const MAX_PROCS = parseInt(process.env.MAX_RCLONE_PROCS || '8', 10) || 8;

const store = new Store({ dataDir: path.resolve(__dirname, process.env.DATA_DIR || 'data'), env: process.env });
const logs = new LogBus();
const props = new PropsStore(store.propsPath);
const locks = new LockManager({ maxSeconds: MAX_LOCK_SEC });
const rclone = new Rclone({ bin: process.env.RCLONE_BIN || 'rclone', store, maxProcs: MAX_PROCS });
const files = new FileService({ store, rclone, props, locks, logs });

const ctx = {
  store,
  logs,
  props,
  locks,
  rclone,
  files,
  version: pkg.version,
  maxLockSec: MAX_LOCK_SEC,
  rcloneInfo: { ok: false, version: null, terabox: false, error: 'Comprobando rclone…' },
};

const handleDav = createDavHandler(ctx);
const handleApi = createApiHandler(ctx);

// --- Archivos estáticos del panel (se leen una vez al arrancar) ---
const PUBLIC_DIR = path.join(__dirname, 'public');
const staticFiles = new Map();

function buildStatic() {
  const add = (urlPath, relFile, type, cache) => {
    const file = path.join(PUBLIC_DIR, relFile);
    if (!fs.existsSync(file)) {
      console.warn(`[static] falta public/${relFile}`);
      return;
    }
    staticFiles.set(urlPath, { body: fs.readFileSync(file), type, cache });
  };
  add('/', 'index.html', MIME.html, 'no-cache');
  add('/index.html', 'index.html', MIME.html, 'no-cache');
  add('/app.js', 'app.js', MIME.js, 'no-cache');
  add('/styles.css', 'styles.css', MIME.css, 'no-cache');
  add('/favicon.svg', 'favicon.svg', 'image/svg+xml', 'public, max-age=86400');
  const fontsDir = path.join(PUBLIC_DIR, 'fonts');
  if (fs.existsSync(fontsDir)) {
    for (const name of fs.readdirSync(fontsDir)) {
      if (name.endsWith('.woff2')) add(`/fonts/${name}`, `fonts/${name}`, 'font/woff2', 'public, max-age=604800, immutable');
    }
  }
}
buildStatic();

function serveStatic(req, res, pathname) {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    sendText(res, 405, 'Método no permitido.\n', { Allow: 'GET, HEAD' });
    return;
  }
  if (pathname === '/panel' || pathname === '/panel/') {
    res.writeHead(302, { Location: '/' });
    res.end();
    return;
  }
  const asset = staticFiles.get(pathname);
  if (!asset) {
    sendText(res, 404, 'No encontrado.\n');
    return;
  }
  const headers = {
    'Content-Type': asset.type,
    'Content-Length': asset.body.length,
    'Cache-Control': asset.cache,
    ...SECURITY_HEADERS,
  };
  if (asset.type === MIME.html) headers['Content-Security-Policy'] = CSP;
  res.writeHead(200, headers);
  res.end(method === 'HEAD' ? undefined : asset.body);
}

const server = http.createServer(async (req, res) => {
  try {
    const pathname = (req.url || '/').split('?')[0];
    if (pathname === '/dav' || pathname.startsWith('/dav/')) {
      await handleDav(req, res);
      return;
    }
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      await handleApi(req, res);
      return;
    }
    serveStatic(req, res, pathname);
  } catch (err) {
    console.error('[http] error no controlado:', err);
    if (!res.headersSent) sendText(res, 500, 'Error interno del servidor.\n');
    else if (!res.destroyed) res.destroy();
  }
});
// Las subidas grandes pueden tardar; no cortar la solicitud por tiempo total.
server.requestTimeout = 0;
server.headersTimeout = 65000;
server.keepAliveTimeout = 65000;

async function detectRclone() {
  try {
    const version = await rclone.versionText();
    const terabox = await rclone.hasTerabox();
    ctx.rcloneInfo = {
      ok: terabox,
      version,
      terabox,
      error: terabox ? null : 'El binario de rclone no incluye el backend terabox. Instala rclone con soporte de TeraBox (ver README).',
    };
  } catch (err) {
    ctx.rcloneInfo = {
      ok: false,
      version: null,
      terabox: false,
      error: `No se pudo ejecutar rclone (${rclone.bin}): ${err.message}`,
    };
  }
  const info = ctx.rcloneInfo;
  logs.add({
    level: info.ok ? 'info' : 'error',
    source: 'system',
    message: info.ok ? `${info.version} listo (backend terabox disponible).` : info.error,
  });
  console.log(info.ok ? `  rclone:  ${info.version} (backend terabox OK)` : `  ATENCIÓN: ${info.error}`);
}

server.listen(PORT, HOST, async () => {
  console.log(`terabox-webdav v${pkg.version}`);
  console.log(`  Panel:   ${store.config.site.publicUrl}/  (escuchando en ${HOST}:${PORT})`);
  console.log(`  WebDAV:  ${store.webdavUrl()}`);
  console.log(`  Datos:   ${store.dataDir}`);
  if (store.generatedPassword) {
    console.log(`  Usuario inicial: ${store.config.auth.user} / contraseña generada: ${store.generatedPassword}`);
    console.log('  Cámbiala en el panel (Ajustes) en cuanto entres.');
  }
  logs.add({ level: 'info', source: 'system', message: `Servidor iniciado en ${HOST}:${PORT}` });

  await detectRclone();
  if (store.config.remote.cookie) {
    files
      .connectionStatus({ force: true })
      .then((view) => {
        logs.add({
          level: view.ok ? 'info' : 'warn',
          source: 'system',
          message: view.ok ? `Conexión con TeraBox verificada (${view.latencyMs} ms).` : `TeraBox no responde: ${view.error}`,
        });
      })
      .catch(() => {});
  }
});

server.on('error', (err) => {
  console.error(`[servidor] ${err.message}`);
  process.exit(1);
});

function shutdown(signal) {
  console.log(`\n[${signal}] cerrando…`);
  props.flush();
  locks.close();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

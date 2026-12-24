// High-level file operations shared by the WebDAV endpoint and the control panel API.

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { AppError, toAppError } from './errors.js';
import { davToRel, joinDav, segmentsOf } from './paths.js';
import { guessMime } from './http.js';
import { ALLOWED_DOMAINS } from './config.js';

export function etagFor(info) {
  const t = info.mtime ? info.mtime.getTime() : 0;
  return `"${t.toString(16)}-${(Number(info.size) || 0).toString(16)}"`;
}

export function makeEntry(davPathValue, info) {
  const segs = segmentsOf(davPathValue);
  const mtime = info.mtime && info.mtime.getTime() > 0 ? info.mtime : null;
  const isDir = !!info.isDir;
  const size = isDir ? 0 : Math.max(0, Number(info.size) || 0);
  const baseName = segs.length ? segs[segs.length - 1] : '';
  const name = info.name || baseName;
  let mime = '';
  if (!isDir) {
    mime = info.mime && info.mime !== 'application/octet-stream' ? info.mime : guessMime(name || baseName);
  }
  return {
    davPath: davPathValue,
    name,
    isDir,
    size,
    mtime,
    mtimeMs: mtime ? mtime.getTime() : 0,
    mime,
    etag: isDir ? '' : etagFor({ mtime, size }),
  };
}

export function parseByteRange(header, size) {
  const m = /^bytes\s*=\s*(\d*)-(\d*)$/i.exec(String(header || '').trim());
  if (!m) return null; // varios rangos o formato desconocido: se sirve el archivo completo
  const [, a, b] = m;
  if (a === '' && b === '') return null;
  if (size <= 0) return 'unsatisfiable';
  let start;
  let end;
  if (a === '') {
    const suffix = parseInt(b, 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return 'unsatisfiable';
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = parseInt(a, 10);
    end = b === '' ? size - 1 : Math.min(parseInt(b, 10), size - 1);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= size || start > end) return 'unsatisfiable';
  }
  return { start, end };
}

export class FileService {
  constructor({ store, rclone, props, locks, logs }) {
    this.store = store;
    this.rclone = rclone;
    this.props = props;
    this.locks = locks;
    this.logs = logs;
    this.tmpDir = store.tmpDir;
    this.connCache = null;
    this.connPromise = null;
    this.quotaCache = null;
    this.quotaPromise = null;
  }

  invalidateQuota() {
    this.quotaCache = null;
    this.connCache = null;
  }

  async stat(davPathValue) {
    const info = await this.rclone.stat(davToRel(davPathValue));
    if (!info) return null;
    return makeEntry(davPathValue, info);
  }

  async list(davPathValue) {
    const raw = await this.rclone.list(davToRel(davPathValue));
    const out = [];
    for (const it of raw) {
      const childPath = joinDav(davPathValue, it.relPath || it.name);
      if (childPath === davPathValue) continue;
      out.push(makeEntry(childPath, it));
    }
    return out;
  }

  async listRecursive(davPathValue) {
    const raw = await this.rclone.listRecursive(davToRel(davPathValue));
    const out = [];
    const seen = new Set();
    for (const it of raw) {
      const childPath = joinDav(davPathValue, it.relPath || it.name);
      if (childPath === davPathValue || seen.has(childPath)) continue;
      seen.add(childPath);
      out.push(makeEntry(childPath, it));
    }
    return out;
  }

  async getQuota({ force = false } = {}) {
    const cached = this.quotaCache;
    if (!force && cached && (cached.quota || Date.now() - cached.ts < 10000)) return cached.quota;
    if (this.quotaPromise) return this.quotaPromise;
    this.quotaPromise = (async () => {
      try {
        const quota = await this.rclone.about();
        this.quotaCache = { ts: Date.now(), quota };
        return quota;
      } catch {
        this.quotaCache = { ts: Date.now(), quota: null };
        return null;
      } finally {
        this.quotaPromise = null;
      }
    })();
    return this.quotaPromise;
  }

  // Tests the TeraBox session through rclone about. Results are cached briefly.
  async connectionStatus({ force = false, timeoutMs } = {}) {
    const remote = this.store.config.remote;
    if (!remote.cookie) {
      return { ok: false, configured: false, error: 'Aún no has guardado la cookie de TeraBox.', latencyMs: null, checkedAt: null, quota: null };
    }
    if (!force && this.connCache && Date.now() - this.connCache.ts < 15000) return this.connCache.view;
    if (this.connPromise) return this.connPromise;
    this.connPromise = (async () => {
      const t0 = Date.now();
      let view;
      try {
        const quota = await this.rclone.about({ timeoutMs });
        view = { ok: true, configured: true, error: null, latencyMs: Date.now() - t0, checkedAt: new Date().toISOString(), quota };
        this.quotaCache = { ts: Date.now(), quota };
      } catch (err) {
        const ae = toAppError(err);
        view = { ok: false, configured: true, error: ae.message, latencyMs: Date.now() - t0, checkedAt: new Date().toISOString(), quota: null };
      }
      this.connCache = { ts: Date.now(), view };
      this.connPromise = null;
      return view;
    })();
    return this.connPromise;
  }

  // Prueba el dominio actual y, si no conecta, los demás de TeraBox. Guarda el
  // primero que funcione; si ninguno responde, deja el dominio original.
  async useWorkingDomain({ timeoutMs = 15000 } = {}) {
    const original = String(this.store.config.remote.domain);
    const configured = !!this.store.config.remote.cookie;
    const candidates = configured ? [original, ...ALLOWED_DOMAINS.filter((d) => d !== original)] : [original];
    let last = null;
    for (const domain of candidates) {
      if (domain !== original) this.store.updateRemote({ domain });
      this.invalidateQuota();
      const connection = await this.connectionStatus({ force: true, timeoutMs });
      last = connection;
      if (connection && connection.ok) {
        return { connected: true, domain, previousDomain: original, domainChanged: domain !== original, connection };
      }
    }
    if (this.store.config.remote.domain !== original) {
      try {
        this.store.updateRemote({ domain: original });
      } catch {
        /* conservar el último dominio probado si falla la escritura */
      }
    }
    const finalDomain = String(this.store.config.remote.domain);
    return {
      connected: false,
      domain: finalDomain,
      previousDomain: original,
      domainChanged: finalDomain !== original,
      connection: last,
    };
  }

  async mkdir(davPathValue) {
    await this.rclone.mkdir(davToRel(davPathValue));
    this.invalidateQuota();
  }

  async deleteResource(entry, davPathValue) {
    if (entry.isDir) await this.rclone.purge(davToRel(davPathValue));
    else await this.rclone.deleteFile(davToRel(davPathValue));
    this.props.deleteUnder(davPathValue);
    this.locks.removeUnder(davPathValue);
    this.invalidateQuota();
  }

  async moveResource(entry, srcDav, dstDav) {
    await this.rclone.move(davToRel(srcDav), davToRel(dstDav));
    this.props.moveUnder(srcDav, dstDav);
    this.locks.removeUnder(srcDav);
    this.invalidateQuota();
  }

  async copyResource(entry, srcDav, dstDav) {
    const relSrc = davToRel(srcDav);
    const relDst = davToRel(dstDav);
    if (!entry.isDir) {
      await this.rclone.copyRemote(relSrc, relDst);
    } else {
      const entries = await this.rclone.listRecursive(relSrc);
      const dirs = entries.filter((e) => e.isDir);
      const hasFiles = entries.some((e) => !e.isDir);
      if (hasFiles) await this.rclone.copyTree(relSrc, relDst);
      else await this.rclone.mkdir(relDst);
      for (const d of dirs) {
        await this.rclone.mkdir(davToRel(joinDav(dstDav, d.relPath)));
      }
    }
    this.props.copyUnder(srcDav, dstDav);
    this.invalidateQuota();
  }

  // Stream the request body to a temp file, then upload it to TeraBox.
  async uploadFromRequest(req, davPathValue) {
    const rel = davToRel(davPathValue);
    const existing = await this.rclone.stat(rel);
    if (existing && existing.isDir) throw new AppError(405, 'Ya existe una carpeta con ese nombre.');
    const tmpFile = path.join(this.tmpDir, `up-${randomUUID()}.part`);
    try {
      await this.#spool(req, tmpFile);
      const size = (await fsp.stat(tmpFile)).size;
      if (size === 0) throw new AppError(422, 'TeraBox no admite archivos vacíos (0 bytes).');
      await this.rclone.copyToLocal(tmpFile, rel);
      this.invalidateQuota();
      return { existed: !!existing, size };
    } finally {
      fsp.rm(tmpFile, { force: true }).catch(() => {});
    }
  }

  #spool(req, tmpFile) {
    return new Promise((resolve, reject) => {
      const out = fs.createWriteStream(tmpFile, { flags: 'wx', mode: 0o600 });
      let settled = false;
      const fail = (err) => {
        if (settled) return;
        settled = true;
        try {
          req.unpipe(out);
        } catch {
          /* ignore */
        }
        out.destroy();
        reject(err);
      };
      req.on('aborted', () => fail(new AppError(400, 'Subida cancelada por el cliente.')));
      req.on('error', (err) => fail(new AppError(400, err.message || 'Error al recibir la subida.')));
      req.on('close', () => {
        if (!req.complete) fail(new AppError(400, 'Subida cancelada por el cliente.'));
      });
      out.on('error', (err) => fail(new AppError(507, `No se pudo escribir el archivo temporal: ${err.message}`)));
      out.on('finish', () => {
        if (settled) return;
        settled = true;
        resolve();
      });
      req.pipe(out);
    });
  }

  // Serve a file with streaming, Range and conditional GET support.
  async serveFile(req, res, davPathValue, { head = false } = {}) {
    const entry = await this.stat(davPathValue);
    if (!entry) throw new AppError(404, 'El archivo no existe.');
    if (entry.isDir) {
      throw new AppError(405, 'El recurso es una carpeta, no un archivo.', {
        headers: { Allow: 'OPTIONS, PROPFIND, PROPPATCH, MKCOL, DELETE, COPY, MOVE, LOCK, UNLOCK' },
      });
    }

    const headers = {
      'Content-Type': entry.mime || 'application/octet-stream',
      'Accept-Ranges': 'bytes',
      ETag: entry.etag,
      'Cache-Control': 'private, max-age=0, must-revalidate',
    };
    if (entry.mtime) headers['Last-Modified'] = entry.mtime.toUTCString();

    const inm = req.headers['if-none-match'];
    if (inm && String(inm).split(',').map((s) => s.trim()).includes(entry.etag)) {
      res.writeHead(304, { ETag: entry.etag, 'Cache-Control': headers['Cache-Control'] });
      res.end();
      return { entry, status: 304 };
    }

    let status = 200;
    let start = 0;
    let end = entry.size - 1;
    const rangeHeader = req.headers.range;
    const ifRange = req.headers['if-range'];
    if (rangeHeader && (!ifRange || String(ifRange).trim() === entry.etag)) {
      const parsed = parseByteRange(String(rangeHeader), entry.size);
      if (parsed === 'unsatisfiable') {
        res.writeHead(416, {
          'Content-Range': `bytes */${entry.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Type': 'text/plain; charset=utf-8',
        });
        res.end('Rango no válido.');
        return { entry, status: 416 };
      }
      if (parsed) {
        status = 206;
        start = parsed.start;
        end = parsed.end;
        headers['Content-Range'] = `bytes ${start}-${end}/${entry.size}`;
      }
    }

    const length = entry.size === 0 ? 0 : end - start + 1;
    headers['Content-Length'] = length;
    res.writeHead(status, headers);
    if (head || length === 0) {
      res.end();
      return { entry, status };
    }

    const stream = await this.rclone.cat(davToRel(davPathValue), { offset: start, count: length });
    let aborted = false;
    const onClose = () => {
      if (!res.writableEnded) {
        aborted = true;
        try {
          stream.child.kill('SIGTERM');
        } catch {
          /* ignore */
        }
      }
    };
    res.on('close', onClose);
    res.on('drain', () => stream.stdout.resume());
    stream.stdout.on('data', (chunk) => {
      if (!res.write(chunk)) stream.stdout.pause();
    });
    const result = await stream.done;
    res.off('close', onClose);
    if (aborted) return { entry, status, aborted: true };
    if (result.code === 0) {
      res.end();
      return { entry, status };
    }
    res.destroy();
    const detail = result.stderr.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).pop() || 'error desconocido';
    throw new AppError(502, `No se pudo leer el archivo desde TeraBox: ${detail}`);
  }
}

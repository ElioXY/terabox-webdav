// rclone CLI wrapper. All TeraBox access goes through these calls; no file data is stored.

import { spawn } from 'node:child_process';
import { RcloneError } from './errors.js';

const NOT_FOUND_RE = /not found|doesn't exist|no such file|directory not found|object not found|couldn't find/i;
const UPLOAD_TIMEOUT_MS = 6 * 60 * 60 * 1000;
const TRANSFER_TIMEOUT_MS = 60 * 60 * 1000;

export function cleanRcloneError(stderr) {
  const raw = String(stderr || '');
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.replace(/^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2} /, '').trim())
    .filter(Boolean)
    .filter((l) => !/^(Transferred:|Checks:|Elapsed time:|Errors:| \* )/.test(l));
  const errLine = [...lines].reverse().find((l) => /^(ERROR|CRITICAL|NOTICE|Fatal error)/i.test(l));
  const pick = errLine || lines[lines.length - 1] || '';
  return pick
    .replace(/^(ERROR|CRITICAL|NOTICE|INFO|DEBUG)\s*:\s*/i, '')
    .replace(/^Failed to [\w-]+:\s*/i, '')
    .slice(0, 400);
}

function parseTime(value) {
  if (!value) return null;
  const d = new Date(value);
  const t = d.getTime();
  if (!Number.isFinite(t) || t <= 0) return null;
  return d;
}

function normalizeEntry(it) {
  const isDir = !!it.IsDir;
  return {
    name: it.Name || '',
    relPath: it.Path || it.Name || '',
    isDir,
    size: isDir ? 0 : Math.max(0, Number(it.Size) || 0),
    mtime: parseTime(it.ModTime),
    mime: it.MimeType || '',
  };
}

export class Rclone {
  constructor({ bin = 'rclone', store, maxProcs = 8 }) {
    this.bin = bin;
    this.store = store;
    this.maxProcs = Math.max(1, maxProcs);
    this.active = 0;
    this.queue = [];
    this.providerCache = null;

    const env = { ...process.env, RCLONE_CONFIG: store.rcloneConfigPath };
    delete env.RCLONE_CONFIG_PASS; // el archivo generado no está cifrado
    this.childEnv = env;
  }

  async #acquire() {
    if (this.active < this.maxProcs) {
      this.active += 1;
      return;
    }
    await new Promise((resolve) => this.queue.push(resolve));
  }

  #release() {
    const next = this.queue.shift();
    if (next) next();
    else this.active = Math.max(0, this.active - 1);
  }

  remoteRef(rel = '') {
    const { name, root } = this.store.config.remote;
    const parts = [];
    if (root) parts.push(String(root).replace(/^\/+|\/+$/g, ''));
    const cleanRel = String(rel || '').replace(/^\/+|\/+$/g, '');
    if (cleanRel) parts.push(cleanRel);
    const p = parts.join('/');
    return p ? `${name}:${p}` : `${name}:`;
  }

  rootRef() {
    return `${this.store.config.remote.name}:`;
  }

  async run(args, { timeoutMs = 60000, maxOut = 32 * 1024 * 1024 } = {}) {
    await this.#acquire();
    try {
      return await new Promise((resolve) => {
        let child;
        try {
          child = spawn(this.bin, args, { env: this.childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
        } catch (err) {
          resolve({ code: -1, stdout: '', stderr: err.message, timedOut: false });
          return;
        }
        const out = [];
        const errs = [];
        let outLen = 0;
        let errLen = 0;
        let timedOut = false;
        const timer =
          timeoutMs > 0
            ? setTimeout(() => {
                timedOut = true;
                child.kill('SIGKILL');
              }, timeoutMs)
            : null;
        timer?.unref?.();
        child.stdout.on('data', (d) => {
          if (outLen < maxOut) {
            out.push(d);
            outLen += d.length;
          }
        });
        child.stderr.on('data', (d) => {
          if (errLen < 262144) {
            errs.push(d);
            errLen += d.length;
          }
        });
        child.on('error', (err) => {
          if (timer) clearTimeout(timer);
          resolve({ code: -1, stdout: Buffer.concat(out).toString('utf8'), stderr: err.message, timedOut: false });
        });
        child.on('close', (code, signal) => {
          if (timer) clearTimeout(timer);
          resolve({
            code: code ?? (signal ? 128 : -1),
            stdout: Buffer.concat(out).toString('utf8'),
            stderr: Buffer.concat(errs).toString('utf8'),
            timedOut,
          });
        });
      });
    } finally {
      this.#release();
    }
  }

  // Spawn a streaming command (rclone cat). The caller must await done.
  async spawnStream(args, { timeoutMs = 0 } = {}) {
    await this.#acquire();
    let child;
    try {
      child = spawn(this.bin, args, { env: this.childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (err) {
      this.#release();
      throw new RcloneError(err.message);
    }
    const errs = [];
    let errLen = 0;
    child.stderr.on('data', (d) => {
      if (errLen < 131072) {
        errs.push(d);
        errLen += d.length;
      }
    });
    let released = false;
    const release = () => {
      if (!released) {
        released = true;
        this.#release();
      }
    };
    let timer = null;
    if (timeoutMs > 0) {
      timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs);
      timer.unref?.();
    }
    const done = new Promise((resolve) => {
      let settled = false;
      const finish = (code, extra = '') => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        release();
        resolve({ code, stderr: Buffer.concat(errs).toString('utf8') + extra });
      };
      child.on('error', (err) => finish(-1, err.message));
      child.on('close', (code, signal) => finish(code ?? (signal ? 128 : -1)));
    });
    return { child, stdout: child.stdout, done };
  }

  #check(result, what) {
    if (result.code === 0) return result;
    if (result.timedOut) throw new RcloneError(`Tiempo de espera agotado (${what}).`, { code: result.code });
    const msg = cleanRcloneError(result.stderr) || `${what}: rclone terminó con código ${result.code}`;
    throw new RcloneError(msg, { code: result.code });
  }

  async versionText() {
    const r = await this.run(['version'], { timeoutMs: 15000, maxOut: 256 * 1024 });
    if (r.code !== 0) throw new RcloneError(cleanRcloneError(r.stderr) || 'rclone no está disponible.');
    const first = r.stdout.split(/\r?\n/)[0].trim();
    return first || 'rclone';
  }

  async hasTerabox() {
    if (this.providerCache !== null) return this.providerCache;
    const r = await this.run(['config', 'providers'], { timeoutMs: 30000 });
    if (r.code !== 0) throw new RcloneError(cleanRcloneError(r.stderr) || 'No se pudo consultar los backends de rclone.');
    let providers;
    try {
      providers = JSON.parse(r.stdout);
    } catch {
      throw new RcloneError('rclone devolvió una lista de backends no válida.');
    }
    this.providerCache = Array.isArray(providers) && providers.some((p) => p && p.Name === 'terabox');
    return this.providerCache;
  }

  // Returns normalized entry info or null if the path does not exist.
  async stat(rel = '') {
    const r = await this.run(['lsjson', '--stat', '--', this.remoteRef(rel)], { timeoutMs: 30000 });
    if (r.code !== 0) {
      if (r.code === 3 || r.code === 4 || NOT_FOUND_RE.test(r.stderr)) return null;
      throw new RcloneError(cleanRcloneError(r.stderr) || `No se pudo consultar el recurso (código ${r.code}).`, { code: r.code });
    }
    if (!r.stdout.trim()) return null;
    let it;
    try {
      it = JSON.parse(r.stdout);
    } catch {
      throw new RcloneError('rclone devolvió una respuesta no válida al consultar el recurso.');
    }
    const info = normalizeEntry(it);
    if (!info.name) info.name = String(rel || '').split('/').filter(Boolean).pop() || '';
    return info;
  }

  async list(rel = '') {
    const r = await this.run(['lsjson', '--', this.remoteRef(rel)], { timeoutMs: 60000 });
    if (r.code !== 0) {
      if (r.code === 3 || r.code === 4 || NOT_FOUND_RE.test(r.stderr)) {
        throw new RcloneError('directory not found', { code: r.code });
      }
      throw new RcloneError(cleanRcloneError(r.stderr) || `No se pudo listar la carpeta (código ${r.code}).`, { code: r.code });
    }
    let arr;
    try {
      arr = JSON.parse(r.stdout || '[]');
    } catch {
      throw new RcloneError('rclone devolvió una lista no válida.');
    }
    if (!Array.isArray(arr)) return [];
    return arr.map((it) => {
      const info = normalizeEntry(it);
      if (!info.relPath) info.relPath = info.name;
      return info;
    });
  }

  async listRecursive(rel = '') {
    const r = await this.run(['lsjson', '-R', '--', this.remoteRef(rel)], { timeoutMs: 240000 });
    if (r.code !== 0) {
      if (r.code === 3 || r.code === 4 || NOT_FOUND_RE.test(r.stderr)) {
        throw new RcloneError('directory not found', { code: r.code });
      }
      throw new RcloneError(cleanRcloneError(r.stderr) || `No se pudo listar la carpeta (código ${r.code}).`, { code: r.code });
    }
    let arr;
    try {
      arr = JSON.parse(r.stdout || '[]');
    } catch {
      throw new RcloneError('rclone devolvió una lista no válida.');
    }
    if (!Array.isArray(arr)) return [];
    return arr.map((it) => {
      const info = normalizeEntry(it);
      if (!info.relPath) info.relPath = info.name;
      return info;
    });
  }

  async about({ timeoutMs = 30000 } = {}) {
    const r = await this.run(['about', '--json', '--', this.rootRef()], { timeoutMs });
    if (r.code !== 0) {
      throw new RcloneError(cleanRcloneError(r.stderr) || 'No se pudo consultar la cuota de TeraBox.', { code: r.code });
    }
    let j;
    try {
      j = JSON.parse(r.stdout);
    } catch {
      throw new RcloneError('rclone devolvió una cuota no válida.');
    }
    const total = Number(j.total);
    const usedRaw = Number(j.used);
    const freeRaw = Number(j.free);
    if (!Number.isFinite(total) || total <= 0) throw new RcloneError('La cuenta no devolvió su cuota de almacenamiento.');
    const used = Number.isFinite(usedRaw) && usedRaw >= 0 ? Math.min(usedRaw, total) : Math.max(0, total - (freeRaw > 0 ? freeRaw : 0));
    const free = Number.isFinite(freeRaw) && freeRaw >= 0 ? freeRaw : Math.max(0, total - used);
    return { total, used, free };
  }

  async mkdir(rel) {
    const r = await this.run(['mkdir', '--', this.remoteRef(rel)], { timeoutMs: 60000 });
    this.#check(r, 'crear carpeta');
  }

  async copyToLocal(localFile, rel) {
    const r = await this.run(['copyto', '--ignore-times', '--', localFile, this.remoteRef(rel)], {
      timeoutMs: UPLOAD_TIMEOUT_MS,
      maxOut: 512 * 1024,
    });
    this.#check(r, 'subir archivo');
  }

  async copyRemote(srcRel, dstRel) {
    const r = await this.run(['copyto', '--', this.remoteRef(srcRel), this.remoteRef(dstRel)], {
      timeoutMs: TRANSFER_TIMEOUT_MS,
      maxOut: 512 * 1024,
    });
    this.#check(r, 'copiar archivo');
  }

  async copyTree(srcRel, dstRel) {
    const r = await this.run(['copy', '--', this.remoteRef(srcRel), this.remoteRef(dstRel)], {
      timeoutMs: TRANSFER_TIMEOUT_MS,
      maxOut: 512 * 1024,
    });
    this.#check(r, 'copiar carpeta');
  }

  async move(srcRel, dstRel) {
    const r = await this.run(['moveto', '--', this.remoteRef(srcRel), this.remoteRef(dstRel)], {
      timeoutMs: TRANSFER_TIMEOUT_MS,
      maxOut: 512 * 1024,
    });
    this.#check(r, 'mover recurso');
  }

  async deleteFile(rel) {
    const r = await this.run(['deletefile', '--', this.remoteRef(rel)], { timeoutMs: 60000 });
    this.#check(r, 'borrar archivo');
  }

  async purge(rel) {
    const r = await this.run(['purge', '--', this.remoteRef(rel)], { timeoutMs: 5 * 60 * 1000 });
    this.#check(r, 'borrar carpeta');
  }

  async cleanup() {
    const r = await this.run(['cleanup', '--', this.rootRef()], { timeoutMs: 120000 });
    this.#check(r, 'vaciar papelera');
  }

  // Streaming read with byte range (for GET / HEAD / panel downloads).
  async cat(rel, { offset = 0, count = null } = {}) {
    const args = ['cat'];
    if (offset > 0) args.push('--offset', String(offset));
    if (count !== null && count !== undefined) args.push('--count', String(count));
    args.push('--', this.remoteRef(rel));
    return this.spawnStream(args);
  }
}

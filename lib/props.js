// Persistent store for WebDAV dead properties (PROPPATCH), stored per DAV path.

import fs from 'node:fs';
import path from 'node:path';
import { isDescendantDav } from './paths.js';

export class PropsStore {
  constructor(file) {
    this.file = file;
    this.timer = null;
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      this.data = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      this.data = {};
    }
  }

  get(davPath) {
    return this.data[davPath] || {};
  }

  set(davPath, name, rawXml) {
    if (!this.data[davPath]) this.data[davPath] = {};
    this.data[davPath][name] = rawXml;
    this.#schedule();
  }

  remove(davPath, name) {
    const props = this.data[davPath];
    if (!props || !(name in props)) return;
    delete props[name];
    if (Object.keys(props).length === 0) delete this.data[davPath];
    this.#schedule();
  }

  deleteUnder(davPath) {
    let changed = false;
    for (const key of Object.keys(this.data)) {
      if (key === davPath || isDescendantDav(key, davPath)) {
        delete this.data[key];
        changed = true;
      }
    }
    if (changed) this.#schedule();
  }

  copyUnder(srcPath, dstPath) {
    let changed = false;
    for (const [key, value] of Object.entries(this.data)) {
      if (key === srcPath || isDescendantDav(key, srcPath)) {
        const target = dstPath + key.slice(srcPath.length);
        this.data[target] = { ...value };
        changed = true;
      }
    }
    if (changed) this.#schedule();
  }

  moveUnder(srcPath, dstPath) {
    this.copyUnder(srcPath, dstPath);
    this.deleteUnder(srcPath);
  }

  #schedule() {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.flush();
    }, 200);
    this.timer.unref?.();
  }

  flush() {
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      const tmp = this.file + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(this.data), { mode: 0o600 });
      fs.renameSync(tmp, this.file);
    } catch (err) {
      console.error('[props] no se pudo guardar:', err.message);
    }
  }
}

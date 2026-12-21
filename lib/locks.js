// In-memory WebDAV write lock manager (RFC 4918 class 2).

import { randomUUID } from 'node:crypto';
import { isDescendantDav, parentDav } from './paths.js';

export function parseIfTokens(header) {
  const tokens = new Set();
  if (!header) return tokens;
  const re = /<([^>]+)>/g;
  let m;
  while ((m = re.exec(String(header)))) {
    const token = m[1].trim();
    if (token.startsWith('opaquelocktoken:')) tokens.add(token);
  }
  return tokens;
}

export class LockManager {
  constructor({ maxSeconds = 86400 } = {}) {
    this.locks = new Map(); // token -> lock
    this.maxSeconds = maxSeconds;
    this.sweepTimer = setInterval(() => this.sweep(), 30000);
    this.sweepTimer.unref?.();
  }

  sweep() {
    const now = Date.now();
    for (const [token, lock] of this.locks) {
      if (lock.expiresAt <= now) this.locks.delete(token);
    }
  }

  activeLocks() {
    this.sweep();
    return [...this.locks.values()];
  }

  byToken(token) {
    const lock = this.locks.get(token);
    if (!lock) return null;
    if (lock.expiresAt <= Date.now()) {
      this.locks.delete(token);
      return null;
    }
    return lock;
  }

  // Locks that protect the resource itself (lock root or depth-infinity ancestor).
  covering(path) {
    return this.activeLocks().filter((l) => l.path === path || (l.depth === 'infinity' && isDescendantDav(path, l.path)));
  }

  // Locks that conflict with a new lock on (path, depth).
  conflicts(path, depth) {
    return this.activeLocks().filter((l) => {
      if (l.path === path) return true;
      if (l.depth === 'infinity' && isDescendantDav(path, l.path)) return true;
      if (depth === 'infinity' && isDescendantDav(l.path, path)) return true;
      return false;
    });
  }

  // First lock that blocks a mutation, ignoring locks whose token the client supplied.
  conflictFor(path, tokens = new Set(), { lockParent = false, checkDescendants = false } = {}) {
    const parent = lockParent ? parentDav(path) : null;
    for (const lock of this.activeLocks()) {
      if (tokens.has(lock.token)) continue;
      if (lock.path === path) return lock;
      if (lock.depth === 'infinity' && isDescendantDav(path, lock.path)) return lock;
      if (parent !== null && lock.path === parent) return lock;
      if (checkDescendants && isDescendantDav(lock.path, path)) return lock;
    }
    return null;
  }

  create({ path, depth = 'infinity', owner = '', timeoutSec }) {
    const seconds = Math.max(5, Math.min(Math.floor(timeoutSec || 3600), this.maxSeconds));
    const token = 'opaquelocktoken:' + randomUUID();
    const lock = {
      token,
      path,
      depth: depth === 'infinity' ? 'infinity' : 0,
      owner,
      createdAt: Date.now(),
      expiresAt: Date.now() + seconds * 1000,
      timeoutSec: seconds,
    };
    this.locks.set(token, lock);
    return lock;
  }

  refresh(token, timeoutSec) {
    const lock = this.byToken(token);
    if (!lock) return null;
    const seconds = Math.max(5, Math.min(Math.floor(timeoutSec || lock.timeoutSec), this.maxSeconds));
    lock.expiresAt = Date.now() + seconds * 1000;
    lock.timeoutSec = seconds;
    return lock;
  }

  remove(token) {
    return this.locks.delete(token);
  }

  removeUnder(path) {
    for (const [token, lock] of [...this.locks]) {
      if (lock.path === path || isDescendantDav(lock.path, path)) this.locks.delete(token);
    }
  }

  close() {
    clearInterval(this.sweepTimer);
  }
}

// In-memory activity log (ring buffer) and request statistics.

export class LogBus {
  constructor(max = 400) {
    this.max = max;
    this.seq = 0;
    this.entries = [];
    this.stats = {
      requests: 0,
      dav: 0,
      api: 0,
      errors: 0,
      byMethod: {},
      startedAt: new Date().toISOString(),
    };
  }

  add({ level = 'info', source = 'system', method = null, path = null, status = null, ms = null, message = '' }) {
    const entry = {
      id: ++this.seq,
      t: new Date().toISOString(),
      level,
      source,
      method,
      path,
      status,
      ms: ms === null || ms === undefined ? null : Math.round(ms),
      message: String(message || '').slice(0, 500),
    };
    this.entries.push(entry);
    if (this.entries.length > this.max) this.entries.splice(0, this.entries.length - this.max);
    return entry;
  }

  count({ source, method, status }) {
    this.stats.requests += 1;
    if (source === 'dav') {
      this.stats.dav += 1;
      const key = String(method || 'UNKNOWN');
      this.stats.byMethod[key] = (this.stats.byMethod[key] || 0) + 1;
    } else if (source === 'api') {
      this.stats.api += 1;
    }
    if (Number(status) >= 400 && Number(status) !== 401) this.stats.errors += 1;
  }

  // Newest first.
  list(limit = 200) {
    return this.entries.slice(-limit).reverse();
  }
}

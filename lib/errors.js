// Error types and mapping from rclone failures to HTTP responses.

export class AppError extends Error {
  constructor(status, message, { headers } = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.headers = headers || {};
  }
}

export class RcloneError extends Error {
  constructor(message, { code = null } = {}) {
    super(message);
    this.name = 'RcloneError';
    this.code = code;
  }
}

// Heuristic classification of rclone / TeraBox error text.
export function errorKind(message) {
  const m = String(message || '').toLowerCase();
  if (/not found|doesn't exist|no such file|directory not found|object not found|couldn't find/.test(m)) return 'notfound';
  if (/failed to login|login|log in|unauthori[sz]ed|session|sign in|not logged|invalid account|cookie/.test(m)) return 'auth';
  if (/empty file|empty files|0 size|unknown size|zero size|refusing to upload/.test(m)) return 'empty';
  if (/quota|not enough (free )?space|insufficient storage|space.*exceed|limit.*exceed|storage.*full|exceeds.*(limit|quota)/.test(m)) return 'quota';
  if (/already exists|directory not empty|file exists/.test(m)) return 'exists';
  if (/unfinished tasks|task.*in progress|operation.*running|please try again later/.test(m)) return 'busy';
  if (/timeout|timed out|deadline exceeded/.test(m)) return 'timeout';
  return 'upstream';
}

export function toAppError(err) {
  if (err instanceof AppError) return err;
  if (err && err.name === 'RcloneError') {
    switch (errorKind(err.message)) {
      case 'notfound':
        return new AppError(404, 'El recurso no existe en TeraBox.');
      case 'exists':
        return new AppError(409, 'El recurso ya existe en TeraBox.');
      case 'empty':
        return new AppError(422, 'TeraBox no admite archivos vacíos (0 bytes).');
      case 'busy':
        return new AppError(409, 'TeraBox está ocupado con otra operación. Espera unos segundos e inténtalo de nuevo.');
      case 'quota':
        return new AppError(507, 'La cuota de TeraBox está llena.');
      case 'auth':
        return new AppError(502, 'La sesión de TeraBox no es válida o expiró. Actualiza la cookie en el panel.');
      case 'timeout':
        return new AppError(504, 'TeraBox tardó demasiado en responder.');
      default:
        return new AppError(502, `Error de TeraBox: ${err.message}`);
    }
  }
  const message = err && err.message ? err.message : 'Error interno del servidor.';
  return new AppError(500, message);
}

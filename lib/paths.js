// Path helpers. WebDAV paths are canonical: "/" for root, "/Docs/a.txt" for children.
// Remote paths (relative to the rclone remote root) have no leading slash: "" or "Docs/a.txt".

import { AppError } from './errors.js';

export function segmentsOf(davPath) {
  if (!davPath || davPath === '/') return [];
  return davPath.split('/').filter(Boolean);
}

export function davPath(segments) {
  return '/' + segments.join('/');
}

export function davToRel(davPathValue) {
  return davPathValue === '/' ? '' : String(davPathValue).replace(/^\/+/, '');
}

export function relToDav(rel) {
  const clean = String(rel || '').replace(/^\/+|\/+$/g, '');
  return clean ? '/' + clean : '/';
}

export function parentDav(davPathValue) {
  if (!davPathValue || davPathValue === '/') return null;
  const idx = davPathValue.lastIndexOf('/');
  return idx <= 0 ? '/' : davPathValue.slice(0, idx);
}

export function joinDav(base, rel) {
  const baseSegs = segmentsOf(base);
  const relSegs = String(rel || '').split('/').filter(Boolean);
  return '/' + [...baseSegs, ...relSegs].join('/');
}

export function isDescendantDav(child, parent) {
  if (parent === '/') return child !== '/';
  return typeof child === 'string' && child.startsWith(parent + '/');
}

// Decode the raw URL part after "/dav" (still percent-encoded) into segments.
export function decodeSegments(rawPathPart) {
  const raw = String(rawPathPart || '');
  const out = [];
  for (const part of raw.split('/')) {
    if (part === '') continue;
    let seg;
    try {
      seg = decodeURIComponent(part);
    } catch {
      throw new AppError(400, 'Ruta no válida.');
    }
    if (seg === '.' || seg === '..' || seg.includes('/') || seg.includes('\0') || /[\u0000-\u001f\u007f]/.test(seg)) {
      throw new AppError(400, 'Ruta no válida.');
    }
    out.push(seg);
  }
  return out;
}

// Normalize a path that arrives JSON-encoded (panel API).
export function normalizeDavInput(input) {
  if (typeof input !== 'string') throw new AppError(400, 'Ruta no válida.');
  let p = input.trim();
  if (p === '') return '/';
  if (!p.startsWith('/')) p = '/' + p;
  const out = [];
  for (const seg of p.split('/')) {
    if (seg === '') continue;
    if (seg === '.' || seg === '..' || /[\u0000-\u001f\u007f]/.test(seg)) throw new AppError(400, 'Ruta no válida.');
    out.push(seg);
  }
  return '/' + out.join('/');
}

// Validate and normalize the optional sub-folder inside the TeraBox account (remote root).
export function normalizeRootInput(input) {
  if (input === undefined || input === null) return '';
  if (typeof input !== 'string') throw new AppError(400, 'La carpeta raíz no es válida.');
  const raw = input.trim().replace(/^\/+|\/+$/g, '');
  if (!raw) return '';
  if (raw.length > 200) throw new AppError(400, 'La carpeta raíz es demasiado larga.');
  const segs = [];
  for (const seg of raw.split('/')) {
    if (seg === '' || seg === '.' || seg === '..' || seg.includes('\0') || /[\u0000-\u001f\u007f]/.test(seg)) {
      throw new AppError(400, 'La carpeta raíz no es válida. Usa segmentos como "TeraBox/WebDAV".');
    }
    segs.push(seg);
  }
  return segs.join('/');
}

export function validateFileName(name) {
  if (typeof name !== 'string') throw new AppError(400, 'Nombre de archivo no válido.');
  if (name === '' || name === '.' || name === '..' || name.length > 250) throw new AppError(400, 'Nombre de archivo no válido.');
  if (/[/\\\u0000-\u001f\u007f]/.test(name)) throw new AppError(400, 'El nombre no puede contener "/", "\\" ni caracteres de control.');
  return name;
}

export function encodeSegment(seg) {
  return encodeURIComponent(seg).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

// Encode a canonical DAV path for use inside an href (without the "/dav" prefix).
export function encodeDavPath(davPathValue) {
  const segs = segmentsOf(davPathValue);
  if (!segs.length) return '/';
  return '/' + segs.map(encodeSegment).join('/');
}

// Full href for a resource, including the mount prefix and trailing slash for collections.
export function hrefFor(davPathValue, isDir) {
  if (davPathValue === '/') return '/dav/';
  const encoded = '/dav' + encodeDavPath(davPathValue);
  return isDir ? encoded + '/' : encoded;
}

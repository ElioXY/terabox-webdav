// terabox-webdav — panel de control (JavaScript sin dependencias, módulo ES).

// ---------------------------------------------------------------------------
// Iconos SVG estáticos
// ---------------------------------------------------------------------------
const ICONS = {
  dashboard:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="9.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="5.5" rx="1.8"/><rect x="13.5" y="12" width="7.5" height="9" rx="1.8"/><rect x="3" y="16" width="7.5" height="5" rx="1.8"/></svg>',
  folder:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.9l2 2.5h7.1A2.5 2.5 0 0 1 21 10v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17z"/></svg>',
  'folder-plus':
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.9l2 2.5h7.1A2.5 2.5 0 0 1 21 10v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17z"/><path d="M12 11v5"/><path d="M9.5 13.5h5"/></svg>',
  link:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L11 4.93"/><path d="M14 11a5 5 0 0 0-7.07 0L4.81 13.12a5 5 0 0 0 7.07 7.07L13 19.07"/></svg>',
  activity:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2.5-7 5 14 2.5-7H21"/></svg>',
  sliders:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h9"/><path d="M17 6h3"/><circle cx="15" cy="6" r="2"/><path d="M4 12h3"/><path d="M11 12h9"/><circle cx="9" cy="12" r="2"/><path d="M4 18h10"/><path d="M18 18h2"/><circle cx="16" cy="18" r="2"/></svg>',
  logout:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  refresh:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>',
  copy:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  alert:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 2.8 19.5h18.4z"/><line x1="12" y1="10" x2="12" y2="14.2"/><circle cx="12" cy="17" r="0.7" fill="currentColor"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4.5 12.5 9.5 17.5 19.5 6.5"/></svg>',
  x:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>',
  search:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>',
  upload:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4"/><polyline points="7 9 12 4 17 9"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>',
  download:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12"/><polyline points="7 11 12 16 17 11"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
  pencil:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10.5-10.5a2.12 2.12 0 0 0-3-3L5 17z"/><line x1="13.5" y1="6.5" x2="17.5" y2="10.5"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 20 7"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><line x1="10" y1="11" x2="10" y2="16"/><line x1="14" y1="11" x2="14" y2="16"/></svg>',
  eye:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
  'eye-off':
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.2A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2"/><path d="M6.6 6.7C3.8 8.5 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.3-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
  lock:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2.2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  info:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16.5"/><circle cx="12" cy="8" r="0.7" fill="currentColor"/></svg>',
  file:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><polyline points="14 3 14 7 18 7"/></svg>',
  image:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m21 15.5-4.5-4.5L7 20.5"/></svg>',
  video:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.2"/><polygon points="10 9 15.5 12 10 15" fill="currentColor" stroke="none"/></svg>',
  audio:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>',
  archive:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9"/><line x1="10" y1="13" x2="14" y2="13"/></svg>',
  server:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><line x1="7" y1="7.5" x2="7.02" y2="7.5"/><line x1="7" y1="16.5" x2="7.02" y2="16.5"/></svg>',
  key:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="M10.8 12.2 20 3"/><path d="M16 7l3 3"/><path d="M18.5 4.5l2 2"/></svg>',
  qr:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><path d="M14 14h3.5v3.5H14z"/><path d="M20.5 14v.01"/><path d="M20.5 20.5v-2.2"/><path d="M17 20.5h.01"/></svg>',
};

const BRAND_SVG =
  '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M17 41.5a11.5 11.5 0 0 1 2.2-22.8 15.5 15.5 0 0 1 29.6 5.4A10.5 10.5 0 0 1 48 44.5" fill="none" stroke="#ffb454" stroke-width="5" stroke-linecap="round"/><circle cx="47" cy="45" r="7.5" fill="#5fd0c0" stroke="#0c1c1f" stroke-width="4"/></svg>';

const DOMAIN_LABELS = {
  'https://www.terabox.com': 'terabox.com (principal)',
  'https://terabox.com': 'terabox.com (sin www)',
  'https://www.nephobox.com': 'nephobox.com (alternativa)',
  'https://www.1024terabox.com': '1024terabox.com',
  'https://www.4funbox.com': '4funbox.com',
  'https://www.mirrobox.com': 'mirrobox.com',
  'https://www.tibibox.com': 'tibibox.com',
};

const SECTIONS = [
  { id: 'resumen', label: 'Resumen', icon: 'dashboard', title: 'Resumen', sub: 'Estado general de tu unidad TeraBox.' },
  { id: 'archivos', label: 'Archivos', icon: 'folder', title: 'Archivos', sub: 'Explora, sube y organiza tu TeraBox.' },
  { id: 'conexion', label: 'Conexión', icon: 'link', title: 'Conexión', sub: 'Cookie, dominio y comportamiento de TeraBox.' },
  { id: 'actividad', label: 'Actividad', icon: 'activity', title: 'Actividad', sub: 'Últimas peticiones al panel y a WebDAV.' },
  { id: 'ajustes', label: 'Ajustes', icon: 'sliders', title: 'Ajustes', sub: 'Credenciales y datos del servidor.' },
];

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------
const state = {
  user: null,
  section: 'resumen',
  status: null,
  config: null,
  logs: [],
  logFilter: 'all',
  files: { path: '/', parent: '/', entries: [], loading: false, error: null, filter: '', reqId: 0 },
  uploads: [],
  uploading: false,
  uploadSeq: 0,
  modalOpen: false,
  pollFastTimer: null,
  pollSlowTimer: null,
  resumenSig: '',
  logSig: '',
  testRunning: false,
};

// ---------------------------------------------------------------------------
// Utilidades DOM
// ---------------------------------------------------------------------------
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'html') node.innerHTML = value; // solo para SVG estático propio
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  appendChildren(node, children);
  return node;
}

function appendChildren(node, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) appendChildren(node, child);
    else if (child instanceof Node) node.appendChild(child);
    else node.appendChild(document.createTextNode(String(child)));
  }
}

function icon(name, cls = '') {
  return el('span', { class: 'icon' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true', html: ICONS[name] || '' });
}

function brandLockup(small = false) {
  return el(
    'div',
    { class: 'brand' + (small ? ' brand-small' : '') },
    el('span', { class: 'brand-mark', html: BRAND_SVG }),
    el('span', { class: 'brand-text' }, 'terabox', el('span', { class: 'brand-tag', text: 'webdav' }))
  );
}

// ---------------------------------------------------------------------------
// Formato
// ---------------------------------------------------------------------------
function fmtBytes(n) {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
  let v = Number(n);
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  const digits = i === 0 ? 0 : v >= 100 ? 0 : v >= 10 ? 1 : 2;
  return `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: digits }).format(v)} ${units[i]}`;
}

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }).format(d);
}

function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(d);
}

function fmtTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(d);
}

function fmtRelative(iso) {
  if (!iso) return '—';
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '—';
  const diff = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (diff < 5) return 'ahora mismo';
  if (diff < 60) return `hace ${diff} s`;
  if (diff < 3600) return `hace ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)} h`;
  return `hace ${Math.floor(diff / 86400)} d`;
}

function fmtUptime(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
  return `${Math.floor(s / 86400)} d ${Math.floor((s % 86400) / 3600)} h`;
}

function fmtMs(ms) {
  if (ms === null || ms === undefined) return '—';
  const n = Number(ms);
  if (!Number.isFinite(n)) return '—';
  return n < 1000 ? `${Math.round(n)} ms` : `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(n / 1000)} s`;
}

function statusClass(status) {
  if (!status) return '';
  if (status >= 500) return 's-err';
  if (status >= 400) return 's-warn';
  return 's-ok';
}

function statusLabel(status) {
  return status ? String(status) : '—';
}

function joinPath(base, name) {
  return (base === '/' ? '' : base) + '/' + name;
}

function parentOf(path) {
  const idx = path.lastIndexOf('/');
  return idx <= 0 ? '/' : path.slice(0, idx);
}

function baseName(path) {
  return path.slice(path.lastIndexOf('/') + 1);
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function api(path, { method = 'GET', body, headers = {} } = {}) {
  const opts = {
    method,
    credentials: 'same-origin',
    headers: { 'X-Requested-With': 'tbx-panel', ...headers },
  };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(path, opts);
  } catch {
    throw new ApiError(0, 'No se pudo contactar con el servidor.');
  }
  const ct = res.headers.get('content-type') || '';
  let data = null;
  if (ct.includes('application/json')) data = await res.json().catch(() => null);
  if (res.status === 401 && path !== '/api/login') {
    handleSessionLost();
    throw new ApiError(401, 'Tu sesión expiró. Vuelve a entrar.');
  }
  if (!res.ok) throw new ApiError(res.status, (data && data.error) || `Error ${res.status}.`);
  return data;
}

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------
function showToast(message, type = 'ok') {
  const root = document.getElementById('toasts');
  const iconName = type === 'error' ? 'alert' : type === 'info' ? 'info' : 'check';
  const node = el('div', { class: `toast toast-${type}`, role: type === 'error' ? 'alert' : 'status' }, icon(iconName), el('span', { text: message }));
  root.appendChild(node);
  const ttl = type === 'error' ? 7000 : 4200;
  setTimeout(() => {
    node.classList.add('is-leaving');
    setTimeout(() => node.remove(), 220);
  }, ttl);
}

function setBusy(btn, busy, label) {
  if (!btn) return;
  if (busy) {
    if (!btn._idleNodes) btn._idleNodes = Array.from(btn.childNodes);
    btn.disabled = true;
    btn.classList.add('is-busy');
    btn.replaceChildren(document.createTextNode(label || 'Un momento…'));
  } else {
    btn.disabled = false;
    btn.classList.remove('is-busy');
    if (btn._idleNodes) {
      btn.replaceChildren(...btn._idleNodes);
      btn._idleNodes = null;
    }
  }
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* probar método clásico */
  }
  try {
    const ta = el('textarea', { readonly: true });
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Modales
// ---------------------------------------------------------------------------
let modalBusy = false;
let qrSessionCleanup = null;
let modalReturnFocus = null;

function closeModal() {
  const cleanup = qrSessionCleanup;
  qrSessionCleanup = null;
  if (cleanup) cleanup();
  document.getElementById('modal-root').replaceChildren();
  state.modalOpen = false;
  modalBusy = false;
  document.body.classList.remove('modal-open');
  const back = modalReturnFocus;
  modalReturnFocus = null;
  if (back && back.isConnected) back.focus();
}

function openModal({ title, message, input, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false, onConfirm }) {
  const root = document.getElementById('modal-root');
  modalReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  state.modalOpen = true;
  modalBusy = false;
  document.body.classList.add('modal-open');
  const errorText = el('span', {});
  const errorBox = el('div', { class: 'form-error', hidden: true, role: 'alert' }, icon('alert'), errorText);
  let inputEl = null;
  const content = [el('h3', { id: 'modal-title', text: title })];
  if (message) content.push(el('p', { text: message }));
  if (input) {
    inputEl = el('input', {
      type: 'text',
      id: 'modal-input',
      value: input.value || '',
      placeholder: input.placeholder || '',
      autocomplete: 'off',
      spellcheck: 'false',
      maxlength: 250,
    });
    content.push(el('div', { class: 'field' }, el('label', { for: 'modal-input', text: input.label || 'Nombre' }), inputEl));
  }
  content.push(errorBox);
  const cancelBtn = el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => { if (!modalBusy) closeModal(); } }, document.createTextNode(cancelLabel));
  const confirmBtn = el('button', { class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`, type: 'button' }, document.createTextNode(confirmLabel));
  const submit = async () => {
    if (modalBusy) return;
    modalBusy = true;
    errorBox.hidden = true;
    confirmBtn.disabled = true;
    const previous = confirmBtn.textContent;
    confirmBtn.textContent = 'Un momento…';
    try {
      await onConfirm(inputEl ? inputEl.value : undefined);
      closeModal();
    } catch (err) {
      modalBusy = false;
      confirmBtn.disabled = false;
      confirmBtn.textContent = previous;
      errorText.textContent = err && err.message ? err.message : 'No se pudo completar la acción.';
      errorBox.hidden = false;
      if (inputEl) inputEl.focus();
    }
  };
  confirmBtn.addEventListener('click', submit);
  if (inputEl) {
    inputEl.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        submit();
      }
    });
  }
  const modal = el(
    'div',
    { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-title' },
    ...content,
    el('div', { class: 'modal-actions' }, cancelBtn, confirmBtn)
  );
  const backdrop = el(
    'div',
    { class: 'modal-backdrop', onclick: (ev) => { if (ev.target === backdrop && !modalBusy) closeModal(); } },
    modal
  );
  root.replaceChildren(backdrop);
  if (inputEl) {
    inputEl.focus();
    const dot = inputEl.value.lastIndexOf('.');
    inputEl.setSelectionRange(0, dot > 0 ? dot : inputEl.value.length);
  } else {
    confirmBtn.focus();
  }
}

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && state.modalOpen) closeModal();
});

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------
function diagramSvg() {
  return `<svg viewBox="0 0 760 280" role="img" aria-label="Esquema: un cliente WebDAV habla con terabox-webdav en tu VPS, que usa rclone para hablar con tu cuenta de TeraBox.">
    <g class="dg-node">
      <rect x="20" y="96" width="194" height="108" rx="14"/>
      <text x="38" y="122" class="dg-kicker">CLIENTE</text>
      <text x="38" y="150" class="dg-title">WebDAV</text>
      <text x="38" y="172" class="dg-sub">Windows · macOS · rclone</text>
    </g>
    <g class="dg-node is-hub">
      <rect x="284" y="72" width="194" height="156" rx="16"/>
      <circle cx="306" cy="96" r="4" class="dg-lamp"/><circle cx="306" cy="96" r="8.5" class="dg-lamp-ring"/>
      <text x="322" y="100" class="dg-kicker" fill="#ffb454">TU VPS</text>
      <text x="302" y="146" class="dg-title">terabox-webdav</text>
      <text x="302" y="168" class="dg-sub">panel + WebDAV</text>
      <text x="302" y="188" class="dg-sub">bloqueos · streaming</text>
    </g>
    <g class="dg-node">
      <rect x="548" y="96" width="194" height="108" rx="14"/>
      <text x="566" y="122" class="dg-kicker">TU CUENTA</text>
      <text x="566" y="150" class="dg-title">TeraBox</text>
      <text x="566" y="172" class="dg-sub">rclone · cookie ndus</text>
    </g>
    <path class="dg-link" d="M 216 150 L 280 150"/>
    <path class="dg-link" d="M 480 150 L 544 150"/>
    <path class="dg-link" d="M 544 176 L 480 176"/>
    <text x="248" y="134" text-anchor="middle" class="dg-label">HTTPS</text>
    <text x="248" y="194" text-anchor="middle" class="dg-label dim">Basic auth</text>
    <text x="512" y="134" text-anchor="middle" class="dg-label">rclone</text>
    <text x="512" y="194" text-anchor="middle" class="dg-label dim">cuota</text>
    <circle r="3.2" class="dg-flow"/>
    <circle r="3.2" class="dg-flow f2"/>
    <circle r="3.2" class="dg-flow f3"/>
  </svg>`;
}

function renderLogin(message = '') {
  stopPolling();
  state.user = null;
  const app = document.getElementById('app');
  app.setAttribute('aria-busy', 'false');

  const errorText = el('span', {});
  const errorBox = el('div', { class: 'form-error', id: 'login-error', role: 'alert', hidden: !message }, icon('alert'), errorText);
  errorText.textContent = message;

  const userInput = el('input', {
    type: 'text',
    id: 'login-user',
    name: 'user',
    autocomplete: 'username',
    autocapitalize: 'none',
    spellcheck: 'false',
    placeholder: 'admin',
    required: true,
  });
  const passInput = el('input', {
    type: 'password',
    id: 'login-pass',
    name: 'pass',
    autocomplete: 'current-password',
    placeholder: 'Tu contraseña',
    required: true,
  });
  const eyeBtn = el('button', { type: 'button', class: 'input-action', 'aria-label': 'Mostrar contraseña', title: 'Mostrar contraseña' }, icon('eye'));
  eyeBtn.addEventListener('click', () => {
    const show = passInput.type === 'password';
    passInput.type = show ? 'text' : 'password';
    eyeBtn.replaceChildren(icon(show ? 'eye-off' : 'eye'));
    eyeBtn.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
    eyeBtn.title = show ? 'Ocultar contraseña' : 'Mostrar contraseña';
    passInput.focus();
  });

  const submitBtn = el('button', { type: 'submit', class: 'btn btn-primary btn-block', id: 'login-submit' }, document.createTextNode('Entrar al panel'));
  const form = el(
    'form',
    { class: 'login-card', id: 'login-form', novalidate: true },
    el(
      'div',
      { class: 'login-card-head' },
      el('span', { class: 'login-kicker', text: 'Panel de control' }),
      el('h2', { text: 'Entrar' }),
      el('p', { text: 'Usa las credenciales de administración de tu servidor.' })
    ),
    el('div', { class: 'field' }, el('label', { for: 'login-user', text: 'Usuario' }), userInput),
    el('div', { class: 'field' }, el('label', { for: 'login-pass', text: 'Contraseña' }), el('div', { class: 'input-wrap' }, passInput, eyeBtn)),
    errorBox,
    submitBtn,
    el('p', { class: 'login-note' }, icon('lock'), el('span', { text: 'Las mismas credenciales sirven para el panel y para el punto WebDAV.' }))
  );
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    errorBox.hidden = true;
    const user = userInput.value.trim();
    const pass = passInput.value;
    if (!user || !pass) {
      errorText.textContent = 'Escribe tu usuario y contraseña.';
      errorBox.hidden = false;
      (user ? passInput : userInput).focus();
      return;
    }
    setBusy(submitBtn, true, 'Entrando…');
    try {
      const res = await api('/api/login', { method: 'POST', body: { user, pass } });
      state.user = res.user || user;
      state.section = 'resumen';
      state.files = { path: '/', parent: '/', entries: [], loading: false, error: null, filter: '', reqId: 0 };
      await enterApp();
    } catch (err) {
      setBusy(submitBtn, false);
      errorText.textContent = err.message || 'No se pudo iniciar sesión.';
      errorBox.hidden = false;
      passInput.select();
    }
  });

  const art = el(
    'section',
    { class: 'login-art' },
    brandLockup(),
    el(
      'div',
      { class: 'login-hero' },
      el('h1', { text: 'Tu TeraBox, montado como un disco de red.' }),
      el('p', { text: 'Un puente WebDAV entre tus dispositivos y tu cuenta de TeraBox. El servidor no guarda archivos: solo los hace pasar.' }),
      el('div', { class: 'diagram', html: diagramSvg() })
    ),
    el('div', { class: 'login-meta' }, el('span', { text: 'RFC 4918' }), el('span', { text: 'HTTPS + Basic auth' }), el('span', { text: 'rclone · terabox' }))
  );
  const panel = el('section', { class: 'login-panel' }, form);
  app.replaceChildren(el('div', { class: 'login' }, art, panel));
  (message ? passInput : userInput).focus();
}

function handleSessionLost() {
  if (!state.user) return;
  closeModal();
  renderLogin('Tu sesión expiró. Vuelve a entrar.');
}

// ---------------------------------------------------------------------------
// Carga de datos
// ---------------------------------------------------------------------------
async function loadConfig() {
  state.config = await api('/api/config');
  return state.config;
}

async function loadStatus(force = false) {
  state.status = await api('/api/status' + (force ? '?refresh=1' : ''));
  updateChrome();
  return state.status;
}

async function loadLogs(throwOnError = false) {
  try {
    const data = await api('/api/logs');
    state.logs = data.logs || [];
    if (state.status && data.stats) state.status.stats = data.stats;
    return true;
  } catch (err) {
    if (throwOnError) throw err;
    return false;
  }
}

function webdavUrl() {
  return (state.config && state.config.webdavUrl) || `${location.origin}/dav/`;
}

function connView() {
  const st = state.status;
  if (!st) return { cls: 'warn', label: 'Comprobando…', pill: 'Comprobando…' };
  const r = st.rclone;
  const c = st.connection;
  if (r && r.ok === false) return { cls: 'err', label: 'rclone no disponible', pill: 'rclone no disponible' };
  if (c && c.ok) return { cls: 'ok', label: 'Conectada', pill: 'Conectado' };
  if (c && c.configured === false) return { cls: 'warn', label: 'Sin configurar', pill: 'Sin configurar' };
  if (!c) return { cls: 'warn', label: 'Comprobando…', pill: 'Comprobando…' };
  return { cls: 'err', label: 'Sin conexión', pill: 'Sin conexión' };
}

function connBadge() {
  const v = connView();
  return el('span', { class: `badge badge-${v.cls}`, id: 'conn-badge' }, el('span', { class: `lamp ${v.cls}` }), el('span', { text: v.label }));
}

function updateChrome() {
  const pill = document.getElementById('conn-pill');
  if (pill) {
    const v = connView();
    pill.replaceChildren(el('span', { class: `lamp ${v.cls}` + (v.cls === 'ok' ? ' pulse' : '') }), el('span', { class: 'conn-text', text: v.pill }));
    pill.title = 'Ir a Conexión';
  }
  const railStatus = document.getElementById('rail-status');
  if (railStatus) {
    const v = connView();
    let host = '';
    try {
      host = new URL(webdavUrl()).host;
    } catch {
      host = '';
    }
    railStatus.replaceChildren(
      el('span', { class: `lamp ${v.cls}` }),
      el('div', {}, el('strong', { text: v.pill }), el('span', { class: 'rail-status-sub', text: host || 'WebDAV' }))
    );
  }
  const railUser = document.getElementById('rail-user-name');
  if (railUser) railUser.textContent = state.user || '';
  const avatar = document.getElementById('avatar');
  if (avatar) avatar.textContent = (state.user || '?').slice(0, 1).toUpperCase();
}

// ---------------------------------------------------------------------------
// Shell y navegación
// ---------------------------------------------------------------------------
function renderShell() {
  const app = document.getElementById('app');
  app.setAttribute('aria-busy', 'false');

  const nav = el('nav', { class: 'nav', 'aria-label': 'Secciones' });
  for (const s of SECTIONS) {
    const btn = el('button', { class: 'nav-item', type: 'button', dataset: { section: s.id }, onclick: () => navigate(s.id) }, icon(s.icon, 'nav-icon'), el('span', { text: s.label }));
    nav.appendChild(btn);
  }
  const rail = el(
    'aside',
    { class: 'rail' },
    el('div', { class: 'rail-top' }, brandLockup(true), nav),
    el(
      'div',
      { class: 'rail-foot' },
      el('div', { class: 'rail-status', id: 'rail-status' }),
      el(
        'div',
        { class: 'rail-user' },
        el('span', { class: 'avatar', id: 'avatar', text: (state.user || '?').slice(0, 1).toUpperCase() }),
        el('span', { class: 'rail-user-name', id: 'rail-user-name', text: state.user || '' }),
        el('button', { class: 'btn btn-ghost btn-icon', type: 'button', id: 'logout-btn', title: 'Cerrar sesión', 'aria-label': 'Cerrar sesión', onclick: logout }, icon('logout'))
      )
    )
  );

  const pill = el('button', { class: 'conn-pill', type: 'button', id: 'conn-pill', title: 'Ir a Conexión', onclick: () => navigate('conexion') });
  const testBtn = el('button', { class: 'btn btn-secondary', type: 'button', id: 'topbar-test', title: 'Probar conexión con TeraBox', onclick: () => runConnectionTest({ button: testBtn }) }, icon('refresh'), el('span', { text: 'Probar conexión' }));
  const logoutMobile = el('button', { class: 'btn btn-ghost btn-icon topbar-logout', type: 'button', title: 'Cerrar sesión', 'aria-label': 'Cerrar sesión', onclick: logout }, icon('logout'));
  const topbar = el(
    'header',
    { class: 'topbar' },
    el(
      'div',
      { class: 'topbar-title' },
      el('span', { class: 'topbar-mark', 'aria-hidden': 'true', html: BRAND_SVG }),
      el('div', { class: 'topbar-heading' }, el('h1', { id: 'page-title', text: 'Resumen' }), el('p', { id: 'page-sub', text: SECTIONS[0].sub }))
    ),
    el('div', { class: 'topbar-actions' }, pill, testBtn, logoutMobile)
  );
  const main = el('main', { class: 'main' }, topbar, el('div', { class: 'view', id: 'view' }));
  app.replaceChildren(el('div', { class: 'shell' }, rail, main));
  updateChrome();
}

async function logout() {
  try {
    await api('/api/logout', { method: 'POST' });
  } catch {
    /* la sesión se limpia igualmente */
  }
  closeModal();
  renderLogin();
}

async function enterApp() {
  await Promise.allSettled([loadConfig(), loadStatus(false), loadLogs()]);
  if (!state.config) {
    try {
      await loadConfig();
    } catch (err) {
      showToast(err.message || 'No se pudo cargar la configuración.', 'error');
    }
  }
  renderShell();
  startPolling();
  navigate('resumen', { animate: true, skipFetch: true });
}

function navigate(section, { animate = true, skipFetch = false } = {}) {
  if (!SECTIONS.some((s) => s.id === section)) section = 'resumen';
  state.section = section;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    const active = btn.dataset.section === section;
    btn.classList.toggle('is-active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
  const meta = SECTIONS.find((s) => s.id === section);
  const titleEl = document.getElementById('page-title');
  const subEl = document.getElementById('page-sub');
  if (titleEl) titleEl.textContent = meta.title;
  if (subEl) subEl.textContent = meta.sub;

  const view = document.getElementById('view');
  if (!view) return;
  view.className = 'view' + (animate ? ' enter' : '');
  view.replaceChildren();

  if (section === 'resumen') {
    state.resumenSig = '';
    renderResumen(view);
    if (!skipFetch) {
      loadStatus(false)
        .catch(() => {})
        .then(() => {
          if (state.section === 'resumen') softRerenderResumen();
        });
      loadLogs()
        .catch(() => {})
        .then(() => {
          if (state.section === 'resumen') softRerenderResumen();
        });
    }
  } else if (section === 'archivos') {
    renderArchivos(view);
  } else if (section === 'conexion') {
    renderConexion(view);
  } else if (section === 'actividad') {
    state.logSig = '';
    renderActividad(view);
    loadLogs()
      .catch(() => {})
      .then(() => {
        if (state.section === 'actividad') softRerenderLogs();
      });
  } else if (section === 'ajustes') {
    renderAjustes(view);
  }
}

function startPolling() {
  stopPolling();
  state.pollFastTimer = setInterval(async () => {
    if (!state.user || document.visibilityState !== 'visible' || state.modalOpen) return;
    if (state.section === 'resumen' || state.section === 'actividad') {
      const ok = await loadLogs();
      if (!ok) return;
      if (state.section === 'resumen') softRerenderResumen();
      else if (state.section === 'actividad') softRerenderLogs();
    }
  }, 4000);
  state.pollSlowTimer = setInterval(async () => {
    if (!state.user || document.visibilityState !== 'visible' || state.modalOpen) return;
    if (state.section === 'resumen' || state.section === 'conexion') {
      try {
        await loadStatus(false);
      } catch {
        return;
      }
      if (state.section === 'resumen') softRerenderResumen();
      else if (state.section === 'conexion') updateConnectionWidgets();
    }
  }, 9000);
}

function stopPolling() {
  if (state.pollFastTimer) clearInterval(state.pollFastTimer);
  if (state.pollSlowTimer) clearInterval(state.pollSlowTimer);
  state.pollFastTimer = null;
  state.pollSlowTimer = null;
}

// ---------------------------------------------------------------------------
// Resumen
// ---------------------------------------------------------------------------
function gaugeSvg(pct) {
  const cx = 132;
  const cy = 128;
  const r = 94;
  const startA = 150;
  const sweep = 240;
  const rad = (deg) => (deg * Math.PI) / 180;
  const pt = (deg, radius = r) => [cx + radius * Math.cos(rad(deg)), cy + radius * Math.sin(rad(deg))];
  const [sx, sy] = pt(startA);
  const [ex, ey] = pt(startA + sweep);
  const f = (n) => n.toFixed(1);
  const track = `M ${f(sx)} ${f(sy)} A ${r} ${r} 0 1 1 ${f(ex)} ${f(ey)}`;
  const clamped = Math.max(0, Math.min(1, Number.isFinite(pct) ? pct : 0));
  let value = '';
  if (clamped > 0.002) {
    const [vx, vy] = pt(startA + sweep * clamped);
    const large = sweep * clamped > 180 ? 1 : 0;
    value = `<path class="gauge-value" d="M ${f(sx)} ${f(sy)} A ${r} ${r} 0 ${large} 1 ${f(vx)} ${f(vy)}" stroke="url(#gaugeGrad)"/>`;
  }
  let ticks = '';
  for (let i = 0; i <= 12; i += 1) {
    const a = startA + (sweep * i) / 12;
    const major = i % 3 === 0;
    const [x1, y1] = pt(a, r + 12);
    const [x2, y2] = pt(a, r + (major ? 20 : 16));
    ticks += `<line class="gauge-tick${major ? ' major' : ''}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`;
  }
  const pctNumber = clamped * 100;
  const pctText = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(pctNumber);
  return `<svg class="gauge" viewBox="0 0 264 204" role="img" aria-label="Uso de almacenamiento: ${pctText} por ciento">
    <defs>
      <linearGradient id="gaugeGrad" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stop-color="#5fd0c0"/><stop offset="0.55" stop-color="#ffd27a"/><stop offset="1" stop-color="#ff9f2e"/>
      </linearGradient>
    </defs>
    ${ticks}
    <path class="gauge-track" d="${track}"/>
    ${value}
    <text class="gauge-num" x="${cx}" y="${cy - 6}" text-anchor="middle">${pctText} %</text>
    <text class="gauge-cap" x="${cx}" y="${cy + 18}" text-anchor="middle">del almacenamiento</text>
  </svg>`;
}

function logItemNode(log) {
  const isErr = (log.status && log.status >= 400) || log.level === 'error';
  return el(
    'li',
    { class: 'feed-item' + (isErr ? ' is-error' : '') },
    el('span', { class: 'feed-time', text: fmtTime(log.t), title: fmtDateTime(log.t) }),
    el('span', { class: 'method-badge', text: log.method || log.source || '—' }),
    el('span', { class: 'feed-path', text: log.path || log.message || '—', title: log.message || log.path || '' }),
    el('span', { class: `status-chip ${statusClass(log.status)}`, text: statusLabel(log.status) })
  );
}

function buildResumen(view) {
  const st = state.status;
  const cfg = state.config;
  const conn = st && st.connection;
  const quota = conn && conn.quota;
  const rcloneInfo = st && st.rclone;
  const remote = (cfg && cfg.remote) || {};
  const cv = connView();

  // --- Cuota ---
  const quotaHead = el(
    'header',
    { class: 'panel-head' },
    el('div', {}, el('h2', { text: 'Almacenamiento TeraBox' }), el('p', { class: 'panel-sub', text: 'Cuota de la cuenta vinculada mediante rclone.' })),
    el('button', { class: 'btn btn-ghost btn-sm', type: 'button', id: 'quota-refresh', onclick: (ev) => runConnectionTest({ button: ev.currentTarget, silent: true }) }, icon('refresh'), el('span', { text: 'Actualizar' }))
  );
  let quotaBody;
  if (quota && quota.total > 0) {
    const usedPct = quota.used / quota.total;
    quotaBody = el(
      'div',
      { class: 'quota-body' },
      el('div', { class: 'gauge-wrap', html: gaugeSvg(usedPct) }),
      el(
        'dl',
        { class: 'quota-stats' },
        el('div', { class: 'qstat' }, el('dt', {}, el('span', { class: 'dot dot-amber' }), 'Usado'), el('dd', { text: fmtBytes(quota.used) })),
        el('div', { class: 'qstat' }, el('dt', {}, el('span', { class: 'dot dot-teal' }), 'Libre'), el('dd', { text: fmtBytes(quota.free) })),
        el('div', { class: 'qstat' }, el('dt', {}, el('span', { class: 'dot dot-muted' }), 'Total'), el('dd', { text: fmtBytes(quota.total) }))
      )
    );
  } else {
    quotaBody = el(
      'div',
      { class: 'quota-empty' },
      el('p', {
        text:
          cv.cls === 'ok'
            ? 'TeraBox no devolvió la cuota de la cuenta en esta comprobación.'
            : 'Cuando guardes tu cookie de TeraBox y la conexión funcione, aquí verás cuánto espacio usas y cuánto te queda.',
      }),
      el('button', { class: 'btn btn-primary', type: 'button', onclick: () => navigate('conexion') }, icon('link'), el('span', { text: cv.cls === 'ok' ? 'Revisar conexión' : 'Configurar conexión' }))
    );
  }
  const stats = (st && st.stats) || {};
  const app = (st && st.app) || {};
  const readout = el(
    'dl',
    { class: 'readout' },
    el('div', {}, el('dt', { text: 'Peticiones WebDAV' }), el('dd', { text: String(stats.dav || 0) })),
    el('div', {}, el('dt', { text: 'Errores' }), el('dd', { class: stats.errors ? 'is-err' : '', text: String(stats.errors || 0) })),
    el('div', {}, el('dt', { text: 'Activo desde' }), el('dd', { text: `hace ${fmtUptime(app.uptime || 0)}` }))
  );
  const quotaPanel = el('section', { class: 'panel col-7 quota-panel' }, quotaHead, quotaBody, readout);

  // --- Punto de montaje ---
  const url = webdavUrl();
  const copyBtn = el('button', { class: 'btn btn-secondary btn-sm', type: 'button', title: 'Copiar URL', onclick: async () => { const ok = await copyText(url); showToast(ok ? 'URL copiada al portapapeles.' : 'No se pudo copiar. Selecciona la URL y cópiala a mano.', ok ? 'ok' : 'error'); } }, icon('copy'), el('span', { text: 'Copiar' }));
  const mountPanel = el(
    'section',
    { class: 'panel col-5 mount-panel' },
    el('header', { class: 'panel-head' }, el('div', {}, el('h2', { text: 'Punto de montaje' }), el('p', { class: 'panel-sub', text: 'Conecta cualquier cliente WebDAV compatible.' }))),
    el('div', { class: 'url-box' }, el('code', { text: url }), copyBtn),
    el('div', { class: 'mount-meta' }, el('span', { class: 'chip', text: url.startsWith('https:') ? 'HTTPS' : 'HTTP' }), el('span', { class: 'chip', text: 'Basic auth' }), el('span', { class: 'chip', text: `usuario: ${(cfg && cfg.auth && cfg.auth.user) || state.user || 'admin'}` })),
    el(
      'div',
      { class: 'clients' },
      el('div', { class: 'client-row' }, el('span', { class: 'client-name', text: 'Windows' }), el('code', { text: 'Explorador → Conectar a unidad de red → pega la URL' })),
      el('div', { class: 'client-row' }, el('span', { class: 'client-name', text: 'macOS' }), el('code', { text: 'Finder → Ir → Conectarse al servidor… → pega la URL' })),
      el('div', { class: 'client-row' }, el('span', { class: 'client-name', text: 'rclone' }), el('code', { text: `rclone config → WebDAV · url ${url}` }))
    )
  );

  // --- Conexión ---
  const kv = el('ul', { class: 'kv' });
  kv.append(
    el('li', {}, el('span', { text: 'rclone' }), el('strong', { class: 'mono', text: rcloneInfo && rcloneInfo.version ? rcloneInfo.version : rcloneInfo && rcloneInfo.error ? 'No disponible' : 'Comprobando…' })),
    el('li', {}, el('span', { text: 'Backend terabox' }), el('strong', { text: rcloneInfo && rcloneInfo.ok ? 'Disponible' : rcloneInfo ? 'No disponible' : '—' })),
    el('li', {}, el('span', { text: 'Cuota' }), el('strong', { text: quota ? `${fmtBytes(quota.used)} de ${fmtBytes(quota.total)}` : '—' })),
    el('li', {}, el('span', { text: 'Latencia' }), el('strong', { text: conn && conn.latencyMs !== null && conn.latencyMs !== undefined ? fmtMs(conn.latencyMs) : '—' })),
    el('li', {}, el('span', { text: 'Última comprobación' }), el('strong', { text: conn && conn.checkedAt ? fmtRelative(conn.checkedAt) : '—', title: conn && conn.checkedAt ? fmtDateTime(conn.checkedAt) : '' }))
  );
  const connChildren = [
    el('header', { class: 'panel-head' }, el('div', {}, el('h2', { text: 'Conexión con TeraBox' }), el('p', { class: 'panel-sub', text: 'Sesión de rclone con tu cuenta.' })), el('span', { class: `badge badge-${cv.cls}` }, el('span', { class: `lamp ${cv.cls}` }), el('span', { text: cv.label }))),
  ];
  if (rcloneInfo && rcloneInfo.ok === false) {
    connChildren.push(el('div', { class: 'notice notice-error' }, icon('alert'), el('span', { text: rcloneInfo.error || 'rclone no está disponible.' })));
  } else if (conn && conn.ok === false) {
    connChildren.push(el('div', { class: `notice ${conn.configured === false ? 'notice-warn' : 'notice-error'}` }, icon(conn.configured === false ? 'info' : 'alert'), el('span', { text: conn.error || 'No se pudo conectar con TeraBox.' })));
  }
  connChildren.push(kv);
  const testBtn = el('button', { class: 'btn btn-secondary btn-sm', type: 'button', onclick: (ev) => runConnectionTest({ button: ev.currentTarget }) }, icon('refresh'), el('span', { text: 'Probar ahora' }));
  connChildren.push(el('div', { class: 'panel-actions' }, testBtn, el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => navigate('conexion') }, icon('sliders'), el('span', { text: 'Configurar conexión' }))));
  const connPanel = el('section', { class: 'panel col-5 conn-panel' }, ...connChildren);

  // --- Actividad reciente ---
  const feed = el('ul', { class: 'feed' });
  const recent = (state.logs || []).slice(0, 7);
  if (recent.length) {
    for (const log of recent) feed.appendChild(logItemNode(log));
  } else {
    feed.appendChild(el('div', { class: 'empty-inline' }, icon('activity'), el('span', { text: 'Aún no hay actividad. Las peticiones WebDAV y los cambios del panel aparecerán aquí.' })));
  }
  const activityPanel = el(
    'section',
    { class: 'panel col-7 activity-panel' },
    el('header', { class: 'panel-head' }, el('div', {}, el('h2', { text: 'Actividad reciente' }), el('p', { class: 'panel-sub', text: 'Últimas peticiones al panel y a WebDAV.' })), el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => navigate('actividad') }, el('span', { text: 'Ver toda' }))),
    feed
  );

  view.replaceChildren(el('div', { class: 'dash' }, quotaPanel, mountPanel, connPanel, activityPanel));
}

function renderResumen(view) {
  buildResumen(view);
  state.resumenSig = resumenSignature();
}

function resumenSignature() {
  const st = state.status;
  const logs = (state.logs || []).slice(0, 7).map((l) => `${l.id}:${l.status}`);
  return JSON.stringify([st && st.connection, st && st.rclone, st && st.stats, logs, webdavUrl(), state.user]);
}

function softRerenderResumen() {
  if (state.section !== 'resumen' || state.modalOpen) return;
  if (resumenSignature() === state.resumenSig) return;
  const view = document.getElementById('view');
  if (!view) return;
  buildResumen(view);
  state.resumenSig = resumenSignature();
}

// ---------------------------------------------------------------------------
// Pruebas de conexión
// ---------------------------------------------------------------------------
async function runConnectionTest({ button = null, silent = false } = {}) {
  if (state.testRunning) return;
  state.testRunning = true;
  setBusy(button, true, 'Probando…');
  try {
    const res = await api('/api/config/test', { method: 'POST' });
    const connection = res && res.connection;
    const domainChanged = !!(res && res.domainChanged);
    if (state.status) state.status.connection = connection;
    try {
      if (domainChanged) state.config = await loadConfig();
      await loadStatus(false);
    } catch {
      /* conservar el estado actual */
    }
    state.testRunning = false;
    if (domainChanged && state.section === 'conexion') renderConexionViewReplace();
    else if (state.section === 'conexion') updateConnectionWidgets();
    if (state.section === 'resumen') softRerenderResumen();
    if (connection) {
      if (connection.ok) {
        if (!silent) {
          const okText = `Conexión correcta con TeraBox (${fmtMs(connection.latencyMs)}).`;
          if (domainChanged) showToast(`El dominio anterior no conectaba; se guardó ${DOMAIN_LABELS[res.domain] || res.domain}. ${okText}`, 'info');
          else showToast(okText);
        }
      } else if (!silent) {
        if (connection.configured === false) showToast(connection.error || 'No se pudo conectar con TeraBox.', 'error');
        else showToast(`Ningún dominio de TeraBox conecta. ${connection.error || 'Revisa la red del servidor.'}`, 'error');
      }
    }
  } catch (err) {
    showToast(err.message || 'No se pudo probar la conexión.', 'error');
  } finally {
    state.testRunning = false;
    setBusy(button, false);
  }
}

// ---------------------------------------------------------------------------
// Archivos
// ---------------------------------------------------------------------------
function fileKind(name) {
  const ext = (String(name || '').split('.').pop() || '').toLowerCase();
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg', 'bmp', 'heic', 'ico'].includes(ext)) return 'image';
  if (['mp4', 'mkv', 'webm', 'mov', 'avi', 'm4v', 'ts', 'flv', 'wmv'].includes(ext)) return 'video';
  if (['mp3', 'flac', 'wav', 'm4a', 'ogg', 'opus', 'aac', 'wma'].includes(ext)) return 'audio';
  if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'iso', 'apk'].includes(ext)) return 'archive';
  return '';
}

function fileIcon(entry) {
  if (entry.isDir) return { icon: 'folder', kind: 'dir' };
  const kind = fileKind(entry.name);
  const map = { image: 'image', video: 'video', audio: 'audio', archive: 'archive' };
  return { icon: map[kind] || 'file', kind };
}

function hasDraggedFiles(ev) {
  const types = ev.dataTransfer && ev.dataTransfer.types;
  if (!types) return false;
  return Array.from(types).includes('Files');
}

function renderArchivos(view) {
  const crumbs = el('nav', { class: 'crumbs', id: 'crumbs', 'aria-label': 'Ruta de carpetas' });
  const searchInput = el('input', { type: 'text', id: 'file-search', placeholder: 'Filtrar en esta carpeta', 'aria-label': 'Filtrar archivos en esta carpeta', autocomplete: 'off', spellcheck: 'false' });
  searchInput.addEventListener('input', () => {
    state.files.filter = searchInput.value;
    renderFileRows();
  });
  const fileInput = el('input', { type: 'file', id: 'file-input', multiple: true, hidden: true });
  fileInput.addEventListener('change', () => {
    handleFiles(fileInput.files);
    fileInput.value = '';
  });
  const uploadBtn = el('button', { class: 'btn btn-primary', type: 'button', id: 'upload-btn', title: 'Subir archivos', 'aria-label': 'Subir archivos', onclick: () => fileInput.click() }, icon('upload'), el('span', { class: 'btn-label-long', text: 'Subir archivos' }));
  const newFolderBtn = el('button', { class: 'btn btn-secondary', type: 'button', id: 'new-folder-btn', title: 'Nueva carpeta', 'aria-label': 'Nueva carpeta', onclick: () => openNewFolderModal() }, icon('folder-plus'), el('span', { class: 'btn-label-long', text: 'Nueva carpeta' }));
  const bar = el(
    'div',
    { class: 'files-bar' },
    crumbs,
    el('div', { class: 'files-actions' }, el('div', { class: 'search-box' }, icon('search'), searchInput), newFolderBtn, uploadBtn, fileInput)
  );

  const targetSpan = el('span', { text: state.files.path });
  const overlay = el('div', { class: 'drop-overlay', hidden: true }, icon('upload'), el('div', { text: 'Suelta los archivos para subirlos' }), targetSpan);
  const tbody = el('tbody', { id: 'file-rows' });
  const table = el(
    'table',
    { class: 'file-table' },
    el(
      'thead',
      {},
      el('tr', {}, el('th', { text: 'Nombre' }), el('th', { class: 'col-size', text: 'Tamaño' }), el('th', { class: 'col-date', text: 'Modificado' }), el('th', { class: 'col-actions' }, el('span', { class: 'sr-only', text: 'Acciones' })))
    ),
    tbody
  );
  const panel = el('section', { class: 'panel file-panel', id: 'file-drop' }, overlay, table);
  tbody.addEventListener('click', onFileRowClick);

  let dragDepth = 0;
  panel.addEventListener('dragenter', (ev) => {
    if (!hasDraggedFiles(ev)) return;
    ev.preventDefault();
    dragDepth += 1;
    overlay.hidden = false;
    panel.classList.add('is-drag');
    targetSpan.textContent = state.files.path;
  });
  panel.addEventListener('dragover', (ev) => {
    if (!hasDraggedFiles(ev)) return;
    ev.preventDefault();
    ev.dataTransfer.dropEffect = 'copy';
  });
  panel.addEventListener('dragleave', (ev) => {
    if (!hasDraggedFiles(ev)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      overlay.hidden = true;
      panel.classList.remove('is-drag');
    }
  });
  panel.addEventListener('drop', (ev) => {
    if (!hasDraggedFiles(ev)) return;
    ev.preventDefault();
    dragDepth = 0;
    overlay.hidden = true;
    panel.classList.remove('is-drag');
    handleFiles(ev.dataTransfer.files);
  });

  const foot = el('p', { class: 'files-foot' }, icon('info'), el('span', { text: 'TeraBox no admite archivos vacíos (0 bytes). Lo que borres irá a la papelera de TeraBox, salvo que actives el borrado permanente en Conexión.' }));
  view.appendChild(el('div', { class: 'files' }, bar, panel, foot));
  renderFileArea();
  loadFiles(state.files.path);
}

async function loadFiles(path, { keepFilter = false } = {}) {
  const reqId = ++state.files.reqId;
  state.files.path = path;
  state.files.loading = true;
  state.files.error = null;
  if (!keepFilter) state.files.filter = '';
  const searchInput = document.getElementById('file-search');
  if (searchInput && !keepFilter) searchInput.value = '';
  if (state.section === 'archivos') renderFileArea();
  try {
    const data = await api(`/api/files?path=${encodeURIComponent(path)}`);
    if (reqId !== state.files.reqId) return;
    state.files.parent = data.parent;
    state.files.entries = data.entries || [];
    state.files.loading = false;
  } catch (err) {
    if (reqId !== state.files.reqId) return;
    state.files.loading = false;
    if (err.status === 404 && path !== '/') {
      showToast('La carpeta ya no existe. Se abrió la raíz.', 'error');
      loadFiles('/');
      return;
    }
    state.files.error = err.message || 'No se pudo listar la carpeta.';
  }
  if (reqId === state.files.reqId && state.section === 'archivos') renderFileArea();
}

function renderFileArea() {
  const crumbs = document.getElementById('crumbs');
  if (!crumbs) return;
  const path = state.files.path;
  const segs = path === '/' ? [] : path.split('/').filter(Boolean);
  const rootLabel = (state.config && state.config.remote && state.config.remote.name) || 'TeraBox';
  const nodes = [];
  nodes.push(
    el(
      'button',
      { class: 'crumb crumb-root' + (segs.length === 0 ? ' is-current' : ''), type: 'button', title: 'Raíz de la cuenta', onclick: () => { if (state.files.path !== '/') loadFiles('/'); } },
      icon('folder'),
      el('span', { text: rootLabel })
    )
  );
  for (let i = 0; i < segs.length; i += 1) {
    const partial = '/' + segs.slice(0, i + 1).join('/');
    const current = i === segs.length - 1;
    nodes.push(el('span', { class: 'crumb-sep', 'aria-hidden': 'true', text: '/' }));
    nodes.push(el('button', { class: 'crumb' + (current ? ' is-current' : ''), type: 'button', title: partial, 'aria-current': current ? 'page' : null, onclick: () => { if (state.files.path !== partial) loadFiles(partial); } }, document.createTextNode(segs[i])));
  }
  crumbs.replaceChildren(...nodes);
  renderFileRows();
}

function stateRow(node) {
  return el('tr', { class: 'state-row' }, el('td', { colspan: 4 }, node));
}

function renderFileRows() {
  const tbody = document.getElementById('file-rows');
  if (!tbody) return;
  const { loading, error, entries, filter } = state.files;
  if (loading) {
    tbody.replaceChildren(stateRow(el('div', { class: 'file-state' }, icon('folder'), el('span', { text: 'Cargando carpeta…' }))));
    return;
  }
  if (error) {
    tbody.replaceChildren(
      stateRow(
        el(
          'div',
          { class: 'file-state' },
          icon('alert'),
          el('strong', { text: 'No se pudo abrir la carpeta' }),
          el('span', { text: error }),
          el('button', { class: 'btn btn-secondary btn-sm', type: 'button', onclick: () => loadFiles(state.files.path) }, icon('refresh'), el('span', { text: 'Reintentar' }))
        )
      )
    );
    return;
  }
  if (!entries.length) {
    tbody.replaceChildren(
      stateRow(
        el(
          'div',
          { class: 'file-state' },
          icon('folder'),
          el('strong', { text: 'Esta carpeta está vacía' }),
          el('span', { text: 'Arrastra archivos aquí o pulsa «Subir archivos» para empezar.' }),
          el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => document.getElementById('file-input')?.click() }, icon('upload'), el('span', { text: 'Subir archivos' }))
        )
      )
    );
    return;
  }
  const needle = filter.trim().toLowerCase();
  const visible = needle ? entries.filter((e) => e.name.toLowerCase().includes(needle)) : entries;
  if (!visible.length) {
    tbody.replaceChildren(stateRow(el('div', { class: 'file-state' }, icon('search'), el('strong', { text: 'Sin resultados' }), el('span', { text: `Ningún elemento coincide con «${filter.trim()}».` }))));
    return;
  }
  tbody.replaceChildren(...visible.map(fileRowNode));
}

function fileRowNode(entry) {
  const { icon: iconName, kind } = fileIcon(entry);
  const typeClass = 'type-icon' + (entry.isDir ? ' is-dir' : kind ? ` is-${kind}` : '');
  const typeIcon = el('span', { class: typeClass }, icon(iconName));
  const nameBtn = entry.isDir
    ? el('button', { class: 'file-name', type: 'button', title: entry.name, dataset: { action: 'open', path: entry.path }, text: entry.name })
    : el('button', { class: 'file-name', type: 'button', title: `Descargar ${entry.name}`, dataset: { action: 'download', path: entry.path, name: entry.name } }, document.createTextNode(entry.name));
  const actions = el('div', { class: 'row-actions' });
  if (!entry.isDir) {
    actions.appendChild(el('button', { class: 'btn btn-ghost btn-icon btn-sm', type: 'button', title: 'Descargar', 'aria-label': `Descargar ${entry.name}`, dataset: { action: 'download', path: entry.path, name: entry.name } }, icon('download')));
  }
  actions.appendChild(el('button', { class: 'btn btn-ghost btn-icon btn-sm', type: 'button', title: 'Renombrar', 'aria-label': `Renombrar ${entry.name}`, dataset: { action: 'rename', path: entry.path, name: entry.name, isdir: entry.isDir ? '1' : '0' } }, icon('pencil')));
  actions.appendChild(el('button', { class: 'btn btn-ghost btn-icon btn-sm act-delete', type: 'button', title: 'Eliminar', 'aria-label': `Eliminar ${entry.name}`, dataset: { action: 'delete', path: entry.path, name: entry.name, isdir: entry.isDir ? '1' : '0' } }, icon('trash')));
  return el(
    'tr',
    { class: 'file-row' },
    el('td', {}, el('div', { class: 'cell-name' }, typeIcon, nameBtn)),
    el('td', { class: 'col-size-cell', text: entry.isDir ? '—' : fmtBytes(entry.size) }),
    el('td', { class: 'col-date-cell', text: entry.mtime ? fmtDate(entry.mtime) : '—', title: entry.mtime ? fmtDateTime(entry.mtime) : '' }),
    el('td', {}, actions)
  );
}

function onFileRowClick(ev) {
  const btn = ev.target.closest('[data-action]');
  if (!btn) return;
  const { action, path, name, isdir } = btn.dataset;
  if (action === 'open') loadFiles(path);
  else if (action === 'download') downloadFile(path, name);
  else if (action === 'rename') openRenameModal(path, name, isdir === '1');
  else if (action === 'delete') openDeleteModal(path, name, isdir === '1');
}

function downloadFile(path, name) {
  const a = el('a', { href: `/api/files/download?path=${encodeURIComponent(path)}`, download: name || baseName(path) });
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function openNewFolderModal() {
  const dir = state.files.path;
  openModal({
    title: 'Nueva carpeta',
    message: `Se creará dentro de ${dir === '/' ? 'la raíz de tu cuenta' : dir}.`,
    input: { label: 'Nombre de la carpeta', placeholder: 'Por ejemplo: Fotos 2027', value: '' },
    confirmLabel: 'Crear carpeta',
    onConfirm: async (value) => {
      const name = String(value || '').trim();
      if (!name) throw new Error('Escribe un nombre para la carpeta.');
      if (/[\\/]/.test(name) || name === '.' || name === '..') throw new Error('El nombre no puede contener «/» ni «\\».');
      await api('/api/files/mkdir', { method: 'POST', body: { path: joinPath(dir, name) } });
      showToast(`Carpeta «${name}» creada.`);
      if (state.section === 'archivos' && state.files.path === dir) await loadFiles(dir);
    },
  });
}

function openRenameModal(path, name, isDir) {
  const parent = parentOf(path);
  const current = baseName(path);
  openModal({
    title: 'Renombrar',
    message: `Ubicación: ${parent === '/' ? 'raíz de la cuenta' : parent}`,
    input: { label: isDir ? 'Nuevo nombre de la carpeta' : 'Nuevo nombre del archivo', value: current },
    confirmLabel: 'Renombrar',
    onConfirm: async (value) => {
      const next = String(value || '').trim();
      if (!next) throw new Error('Escribe un nombre.');
      if (/[\\/]/.test(next) || next === '.' || next === '..') throw new Error('El nombre no puede contener «/» ni «\\».');
      if (next === current) return;
      await api('/api/files/rename', { method: 'POST', body: { from: path, to: joinPath(parent, next) } });
      showToast('Nombre actualizado.');
      if (state.section === 'archivos') await loadFiles(state.files.path, { keepFilter: true });
    },
  });
}

function openDeleteModal(path, name, isDir) {
  const label = name || baseName(path);
  const message = isDir
    ? `Se eliminará la carpeta «${label}» con todo su contenido. Si el borrado permanente está desactivado, TeraBox la enviará a su papelera.`
    : `Se eliminará «${label}». Si el borrado permanente está desactivado, TeraBox lo enviará a su papelera.`;
  openModal({
    title: '¿Eliminar este elemento?',
    message,
    confirmLabel: 'Eliminar',
    danger: true,
    onConfirm: async () => {
      const res = await api('/api/files/delete', { method: 'POST', body: { paths: [path] } });
      if (res && res.errors && res.errors.length) throw new Error(res.errors[0].error || 'No se pudo eliminar.');
      showToast(`«${label}» eliminado.`);
      if (state.section === 'archivos') await loadFiles(state.files.path, { keepFilter: true });
      loadStatus(false).catch(() => {});
    },
  });
}

// ---------------------------------------------------------------------------
// Subidas
// ---------------------------------------------------------------------------
function handleFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  const dir = state.files.path;
  for (const file of files) {
    const empty = file.size === 0;
    state.uploads.push({
      id: ++state.uploadSeq,
      file,
      name: file.name,
      size: file.size,
      loaded: 0,
      dir,
      status: empty ? 'error' : 'queued',
      error: empty ? 'TeraBox no admite archivos vacíos (0 bytes).' : '',
    });
  }
  renderTray();
  processUploads();
}

async function processUploads() {
  if (state.uploading) return;
  state.uploading = true;
  let anyDone = false;
  try {
    for (;;) {
      const item = state.uploads.find((u) => u.status === 'queued');
      if (!item) break;
      item.status = 'uploading';
      renderTray();
      try {
        await uploadOne(item);
        item.status = 'done';
        item.loaded = item.size;
        anyDone = true;
      } catch (err) {
        item.status = 'error';
        item.error = err && err.message ? err.message : 'Error al subir el archivo.';
      }
      renderTray();
    }
  } finally {
    state.uploading = false;
  }
  if (anyDone) {
    if (state.section === 'archivos') loadFiles(state.files.path, { keepFilter: true }).catch(() => {});
    loadStatus(false).catch(() => {});
  }
}

function uploadOne(item) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/files/upload?dir=${encodeURIComponent(item.dir)}&name=${encodeURIComponent(item.name)}`);
    xhr.setRequestHeader('X-Requested-With', 'tbx-panel');
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        item.loaded = ev.loaded;
        item.size = ev.total || item.size;
        const row = document.querySelector(`[data-up-id="${item.id}"]`);
        if (row) updateTrayItem(row, item);
        else renderTray();
      }
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else if (xhr.status === 401) reject(new Error('Tu sesión expiró. Vuelve a entrar.'));
      else reject(new Error((data && data.error) || `Error ${xhr.status} al subir.`));
    };
    xhr.onerror = () => reject(new Error('Se perdió la conexión durante la subida.'));
    xhr.onabort = () => reject(new Error('Subida cancelada.'));
    xhr.send(item.file);
  });
}

function uploadPercent(item) {
  if (item.status === 'done') return 100;
  if (!item.size) return 0;
  return Math.min(100, Math.round((item.loaded / item.size) * 100));
}

function updateTrayItem(row, item) {
  const pct = uploadPercent(item);
  const pctEl = row.querySelector('.up-pct');
  const prog = row.querySelector('progress');
  const statusEl = row.querySelector('.up-status');
  if (pctEl) pctEl.textContent = `${pct} %`;
  if (prog) prog.value = pct;
  if (statusEl) statusEl.textContent = item.status === 'uploading' ? `Subiendo… ${fmtBytes(item.loaded)} de ${fmtBytes(item.size)}` : '';
}

function renderTray() {
  const root = document.getElementById('upload-tray');
  if (!root) return;
  if (!state.uploads.length) {
    root.replaceChildren();
    return;
  }
  const total = state.uploads.length;
  const done = state.uploads.filter((u) => u.status === 'done').length;
  const active = state.uploads.some((u) => u.status === 'queued' || u.status === 'uploading');
  const clearBtn = el('button', {
    class: 'btn btn-ghost btn-icon btn-sm',
    type: 'button',
    title: 'Quitar subidas terminadas',
    'aria-label': 'Quitar subidas terminadas',
    onclick: () => {
      state.uploads = state.uploads.filter((u) => u.status === 'queued' || u.status === 'uploading');
      renderTray();
    },
  }, icon('x'));
  const list = el('ul', { class: 'tray-list' });
  for (const item of state.uploads) {
    const pct = uploadPercent(item);
    let statusText = 'En cola…';
    if (item.status === 'uploading') statusText = `Subiendo… ${fmtBytes(item.loaded)} de ${fmtBytes(item.size)}`;
    else if (item.status === 'done') statusText = item.dir === '/' ? 'Listo' : `Listo · ${item.dir}`;
    else if (item.status === 'error') statusText = item.error || 'Error al subir.';
    const li = el(
      'li',
      { class: `up-item is-${item.status}`, dataset: { upId: String(item.id) } },
      el('div', { class: 'up-top' }, el('span', { class: 'up-name', text: item.name, title: item.name }), el('span', { class: 'up-pct', text: item.status === 'queued' || item.status === 'error' ? '—' : `${pct} %` })),
      el('progress', { class: 'up-progress', max: '100', value: String(pct), 'aria-label': `Progreso de ${item.name}` }),
      el('span', { class: 'up-status', text: statusText, title: item.status === 'error' ? item.error : '' })
    );
    list.appendChild(li);
  }
  const card = el(
    'div',
    { class: 'tray-card' },
    el(
      'div',
      { class: 'tray-head' },
      el('strong', { text: 'Subidas' }),
      el('span', { text: `${done} de ${total} completadas` }),
      active ? el('span', { class: 'tray-working', text: 'En curso…' }) : clearBtn
    ),
    list
  );
  root.replaceChildren(card);
}

// ---------------------------------------------------------------------------
// Conexión
// ---------------------------------------------------------------------------
function openQrLoginModal() {
  closeModal();
  const root = document.getElementById('modal-root');
  modalReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  state.modalOpen = true;
  document.body.classList.add('modal-open');

  let id = null;
  let timer = null;
  let finished = false;
  let closed = false;

  qrSessionCleanup = () => {
    closed = true;
    if (timer) clearInterval(timer);
    timer = null;
    if (id && !finished) {
      const cancelId = id;
      id = null;
      api(`/api/config/qr/${cancelId}/cancel`, { method: 'POST' }).catch(() => {});
    }
    id = null;
  };

  const body = el('div', { class: 'qr-body' });
  const errorText = el('span', {});
  const errorBox = el('div', { class: 'form-error', role: 'alert', hidden: true }, icon('alert'), errorText);
  const actions = el('div', { class: 'modal-actions' });
  const modalEl = el(
    'div',
    { class: 'modal modal-qr', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'qr-modal-title' },
    el('h3', { id: 'qr-modal-title', text: 'Iniciar sesión con código QR' }),
    body,
    errorBox,
    actions
  );
  const backdrop = el(
    'div',
    { class: 'modal-backdrop', onclick: (ev) => { if (ev.target === backdrop) closeModal(); } },
    modalEl
  );
  root.replaceChildren(backdrop);

  const cancelButton = () =>
    el('button', { class: 'btn btn-ghost', type: 'button', id: 'qr-cancel', onclick: () => closeModal() }, document.createTextNode('Cancelar'));

  const showError = (message) => {
    errorText.textContent = message;
    errorBox.hidden = false;
    const retryBtn = el('button', { class: 'btn btn-primary', type: 'button', id: 'qr-retry', onclick: () => start() }, el('span', { text: 'Generar otro código' }));
    actions.replaceChildren(
      retryBtn,
      el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => closeModal() }, document.createTextNode('Cerrar'))
    );
    retryBtn.focus();
  };

  const start = async () => {
    if (closed) return;
    if (timer) clearInterval(timer);
    timer = null;
    if (id && !finished) api(`/api/config/qr/${id}/cancel`, { method: 'POST' }).catch(() => {});
    id = null;
    finished = false;
    errorBox.hidden = true;
    actions.replaceChildren(cancelButton());
    actions.querySelector('.btn')?.focus();
    body.replaceChildren(
      el('div', { class: 'qr-loading', role: 'status' }, el('span', { class: 'lamp warn pulse' }), el('span', { text: 'Generando código QR…' }))
    );

    let data;
    try {
      data = await api('/api/config/qr', { method: 'POST' });
    } catch (err) {
      if (closed) return;
      body.replaceChildren();
      showError(err.message || 'No se pudo generar el código QR.');
      return;
    }
    if (closed) {
      api(`/api/config/qr/${data.id}/cancel`, { method: 'POST' }).catch(() => {});
      return;
    }
    id = data.id;

    const statusLamp = el('span', { class: 'lamp warn pulse' });
    const statusText = el('span', { text: 'Esperando que escanees el código con la app de TeraBox…' });
    const countdown = el('p', { class: 'qr-hint' });
    const expiresAt = Number(data.expiresAt) || Date.now() + 180000;
    let stage = 'waiting';
    const updateCountdown = () => {
      if (stage === 'connecting') {
        countdown.textContent = 'Esto puede tardar unos segundos.';
        return;
      }
      const left = Math.max(0, Math.round((expiresAt - Date.now()) / 1000));
      countdown.textContent = left > 0 ? `El código caduca en ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} min.` : 'El código está caducando…';
    };
    updateCountdown();
    body.replaceChildren(
      el('div', { class: 'qr-frame' }, el('img', { class: 'qr-image', src: data.qr, alt: 'Código QR para iniciar sesión en TeraBox', width: '200', height: '200' })),
      el(
        'div',
        { class: 'qr-side' },
        el('p', { text: 'Abre la app de TeraBox en tu teléfono, elige escanear un código QR y confirma el inicio de sesión. La cookie se guardará sola.' }),
        el('div', { class: 'qr-status', role: 'status', 'aria-live': 'polite' }, statusLamp, statusText),
        countdown
      )
    );

    let polling = false;
    let failures = 0;
    const stopTimer = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const fail = (message) => {
      finished = true;
      id = null;
      stopTimer();
      body.replaceChildren();
      showError(message);
    };

    timer = setInterval(async () => {
      if (closed || !id || polling) return;
      polling = true;
      updateCountdown();
      try {
        const res = await api(`/api/config/qr/${id}`);
        failures = 0;
        if (closed) return;
        if (res.status === 'scanned') {
          stage = 'waiting';
          statusLamp.className = 'lamp ok pulse';
          statusText.textContent = 'Código escaneado. Confirma el inicio de sesión en la app de TeraBox.';
        } else if (res.status === 'connecting') {
          stage = 'connecting';
          statusLamp.className = 'lamp ok pulse';
          statusText.textContent = 'Sesión confirmada. Buscando un dominio de TeraBox que conecte…';
          countdown.textContent = 'Esto puede tardar unos segundos.';
        } else if (res.status === 'done') {
          finished = true;
          id = null;
          stopTimer();
          const who = res.user ? ` como ${res.user}` : '';
          closeModal();
          try {
            state.config = await loadConfig();
            await loadStatus(false);
          } catch {
            /* la interfaz se actualizará en el siguiente ciclo */
          }
          renderConexionViewReplace();
          if (res.connected === false) {
            showToast(`Sesión de TeraBox iniciada${who}, pero ningún dominio conecta. Revisa la red del servidor.`, 'error');
          } else if (res.domainChanged) {
            showToast(`Sesión iniciada${who}. El dominio anterior no conectaba; se guardó ${DOMAIN_LABELS[res.domain] || res.domain}.`, 'info');
          } else {
            showToast(`Sesión de TeraBox iniciada${who}.`, 'info');
          }
        } else if (res.status === 'expired' || res.status === 'error' || res.status === 'cancelled') {
          fail(res.message || (res.status === 'expired' ? 'El código QR caducó. Genera uno nuevo.' : 'No se pudo iniciar sesión con el código QR.'));
        }
      } catch (err) {
        if (closed) return;
        if (err && (err.status === 404 || err.status === 401)) {
          fail(err.message || 'El código QR ya no es válido. Genera uno nuevo.');
          return;
        }
        failures += 1;
        if (failures >= 4) fail(err.message || 'No se pudo consultar el estado del código QR.');
      } finally {
        polling = false;
      }
    }, 2000);
  };

  start();
}

function renderConexion(view) {
  const cfg = state.config || { remote: {}, auth: {}, domains: [] };
  const remote = cfg.remote || {};
  const cv = connView();

  const cookieInput = el('textarea', {
    id: 'cfg-cookie',
    class: 'mono',
    rows: 3,
    placeholder: remote.hasCookie ? 'Pega aquí una cookie nueva para reemplazarla' : 'ndus=… (o pega aquí todas las cookies de terabox.com)',
    spellcheck: 'false',
    autocomplete: 'off',
  });
  cookieInput.value = '';
  const cookieHint = remote.hasCookie
    ? `Cookie guardada (${remote.cookieHint || '••••'}). Déjalo vacío para conservarla o pega una nueva.`
    : 'Aún no hay cookie guardada. Usa el código QR o pega aquí tu cookie.';

  const domainSelect = el('select', { id: 'cfg-domain' });
  const domains = cfg.domains && cfg.domains.length ? cfg.domains : [remote.domain || 'https://www.terabox.com'];
  for (const d of domains) {
    const opt = el('option', { value: d }, document.createTextNode(DOMAIN_LABELS[d] || d));
    if (d === remote.domain) opt.selected = true;
    domainSelect.appendChild(opt);
  }
  if (remote.domain && !domains.includes(remote.domain)) {
    const opt = el('option', { value: remote.domain, selected: true }, document.createTextNode(remote.domain));
    domainSelect.appendChild(opt);
  }

  const rootInput = el('input', { type: 'text', id: 'cfg-root', value: remote.root || '', placeholder: 'toda la cuenta', spellcheck: 'false', autocomplete: 'off', maxlength: 200 });
  const threadsInput = el('input', { type: 'number', id: 'cfg-threads', min: 1, max: 16, step: 1, value: String(remote.uploadThreads || 5) });
  const permanentInput = el('input', { type: 'checkbox', id: 'cfg-permanent' });
  permanentInput.checked = !!remote.deletePermanently;

  const errorText = el('span', {});
  const errorBox = el('div', { class: 'form-error', id: 'conn-error', role: 'alert', hidden: true }, icon('alert'), errorText);
  const saveBtn = el('button', { type: 'submit', class: 'btn btn-primary', id: 'conn-save' }, icon('check'), el('span', { text: 'Guardar cambios' }));
  const testBtn = el('button', { type: 'button', class: 'btn btn-secondary', id: 'conn-test' }, icon('refresh'), el('span', { text: 'Probar conexión' }));
  const cleanupBtn = el('button', { type: 'button', class: 'btn btn-ghost btn-danger-text', id: 'conn-cleanup' }, icon('trash'), el('span', { text: 'Vaciar papelera' }));
  const qrBtn = el('button', { type: 'button', class: 'btn btn-secondary', id: 'qr-login-btn', onclick: openQrLoginModal }, icon('qr'), el('span', { text: 'Iniciar sesión con QR' }));

  const form = el(
    'form',
    { class: 'panel col-7 form-panel', id: 'conn-form', novalidate: true },
    el('header', { class: 'panel-head' }, el('div', {}, el('h2', { text: 'Sesión de TeraBox' }), el('p', { class: 'panel-sub', text: 'Cookie y ajustes del remoto de rclone.' })), connBadge()),
    el('div', { class: 'field' }, el('label', { for: 'cfg-cookie' }, 'Cookie de TeraBox', el('span', { class: 'label-hint', text: 'ndus' })), cookieInput, el('p', { class: 'hint', text: cookieHint })),
    el(
      'div',
      { class: 'qr-login-box' },
      el('div', {}, el('strong', { text: 'Entrar sin copiar la cookie' }), el('p', { class: 'hint', text: 'Genera un código QR y confírmalo con la app de TeraBox en tu teléfono. La cookie se guarda sola.' })),
      qrBtn
    ),
    el(
      'div',
      { class: 'field-row' },
      el('div', { class: 'field' }, el('label', { for: 'cfg-domain', text: 'Dominio de TeraBox' }), domainSelect, el('p', { class: 'hint', text: 'Si terabox.com no carga en tu red, prueba una alternativa.' })),
      el('div', { class: 'field' }, el('label', { for: 'cfg-root' }, 'Carpeta raíz', el('span', { class: 'label-hint', text: 'opcional' })), el('div', { class: 'input-prefix' }, el('span', { class: 'prefix', text: `${remote.name || 'terabox'}:` }), rootInput), el('p', { class: 'hint', text: 'Déjala vacía para montar toda la cuenta o escribe una subcarpeta.' }))
    ),
    el(
      'div',
      { class: 'field-row' },
      el('div', { class: 'field' }, el('label', { for: 'cfg-threads', text: 'Hilos de subida' }), threadsInput, el('p', { class: 'hint', text: 'Entre 1 y 16. Más hilos suben más rápido, pero TeraBox puede limitar.' })),
      el('div', { class: 'field' }, el('span', { class: 'field-label', text: 'Borrado' }), el('label', { class: 'switch' }, permanentInput, el('span', { class: 'switch-track' }), el('span', { class: 'switch-text', text: 'Borrar permanentemente (sin papelera)' })))
    ),
    errorBox,
    el('div', { class: 'form-actions' }, saveBtn, testBtn, el('span', { class: 'spacer' }), cleanupBtn)
  );
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    errorBox.hidden = true;
    const body = {
      root: rootInput.value,
      domain: domainSelect.value,
      deletePermanently: permanentInput.checked,
      uploadThreads: Number(threadsInput.value),
    };
    const cookie = cookieInput.value.trim();
    if (cookie) body.cookie = cookie;
    setBusy(saveBtn, true, cookie ? 'Guardando y probando…' : 'Guardando…');
    try {
      const saved = await api('/api/config', { method: 'PUT', body });
      const probe = saved.probe || null;
      delete saved.probe;
      state.config = saved;
      cookieInput.value = '';
      setBusy(saveBtn, false);
      if (probe) {
        // El servidor ya probó los dominios al guardar la cookie; no hace falta otra prueba.
        const connection = probe.connection;
        if (state.status) state.status.connection = connection;
        try {
          await loadStatus(false);
        } catch {
          /* conservar el estado actual */
        }
        renderConexionViewReplace();
        if (state.section === 'resumen') softRerenderResumen();
        if (connection && connection.ok) {
          if (probe.domainChanged) {
            showToast(`Cambios guardados. El dominio anterior no conectaba; se guardó ${DOMAIN_LABELS[probe.domain] || probe.domain}.`, 'info');
          } else {
            showToast(`Cambios guardados. Conexión correcta con TeraBox (${fmtMs(connection.latencyMs)}).`);
          }
        } else if (connection && connection.configured === false) {
          showToast(connection.error || 'No se pudo conectar con TeraBox.', 'error');
        } else {
          const detail = connection && connection.error ? ` ${connection.error}` : ' Revisa la red del servidor.';
          showToast(`Cambios guardados, pero ningún dominio de TeraBox conecta.${detail}`, 'error');
        }
      } else {
        showToast('Cambios guardados. Probando la conexión…', 'info');
        renderConexionViewReplace();
        await runConnectionTest({ button: document.getElementById('conn-test'), silent: false });
      }
    } catch (err) {
      setBusy(saveBtn, false);
      errorText.textContent = err.message || 'No se pudieron guardar los cambios.';
      errorBox.hidden = false;
    }
  });
  testBtn.addEventListener('click', () => runConnectionTest({ button: testBtn }));
  cleanupBtn.addEventListener('click', () => {
    openModal({
      title: '¿Vaciar la papelera de TeraBox?',
      message: 'Se borrarán de forma permanente los archivos que estén en la papelera de tu cuenta de TeraBox. Esta acción no se puede deshacer.',
      confirmLabel: 'Vaciar papelera',
      danger: true,
      onConfirm: async () => {
        await api('/api/config/cleanup', { method: 'POST' });
        showToast('Papelera de TeraBox vaciada.');
      },
    });
  });

  const steps = el(
    'section',
    { class: 'panel steps-panel' },
    el('header', { class: 'panel-head' }, el('div', {}, el('h2', { text: 'Cómo obtener la cookie' }), el('p', { class: 'panel-sub', text: 'Con el código QR del formulario o copiándola de tu navegador.' }))),
    el('p', { class: 'hint', text: 'La forma más rápida es pulsar «Iniciar sesión con QR» y confirmar con la app de TeraBox. Si prefieres hacerlo a mano:' }),
    el(
      'ol',
      { class: 'steps' },
      el('li', {}, el('span', {}, 'Abre ', el('strong', { text: 'terabox.com' }), ' en el navegador e inicia sesión con tu cuenta.')),
      el('li', {}, el('span', {}, 'Abre las herramientas de desarrollo con ', el('code', { text: 'F12' }), ' y ve a ', el('strong', { text: 'Aplicación → Cookies → terabox.com' }), '. En Firefox: Almacenamiento → Cookies.')),
      el('li', {}, el('span', {}, 'Busca la cookie llamada ', el('code', { text: 'ndus' }), ' y copia su valor. También puedes instalar una extensión de cookies y copiar la cadena completa.')),
      el('li', {}, el('span', {}, 'Pega el valor o la cadena en el formulario, pulsa ', el('strong', { text: 'Guardar cambios' }), ' y espera la comprobación automática.'))
    ),
    el('div', { class: 'notice notice-warn' }, icon('info'), el('span', { text: 'La cookie caduca al cerrar sesión en TeraBox o al cambiar de red. Si la conexión falla, repite estos pasos. Se guarda solo en el servidor (data/rclone.conf, permisos 600).' }))
  );

  const testPanel = el(
    'section',
    { class: 'panel test-panel' },
    el('header', { class: 'panel-head' }, el('div', {}, el('h2', { text: 'Última comprobación' }), el('p', { class: 'panel-sub', text: 'Resultado de la prueba con rclone.' }))),
    el('div', { id: 'test-panel-body' }, renderTestBody())
  );

  view.appendChild(el('div', { class: 'dash' }, form, el('div', { class: 'col-5 stack' }, steps, testPanel)));
}

function renderConexionViewReplace() {
  if (state.section !== 'conexion') return;
  const view = document.getElementById('view');
  if (!view) return;
  view.replaceChildren();
  renderConexion(view);
}

function renderTestBody() {
  const st = state.status;
  const conn = st && st.connection;
  const rcloneInfo = st && st.rclone;
  if (state.testRunning) {
    return el('div', { class: 'test-result' }, el('div', { class: 'test-verdict idle' }, el('span', { class: 'lamp warn pulse' }), el('span', { text: 'Probando conexión con TeraBox…' })));
  }
  if (rcloneInfo && rcloneInfo.ok === false) {
    return el('div', { class: 'test-result' }, el('div', { class: 'test-verdict err' }, el('span', { class: 'lamp err' }), el('span', { text: 'rclone no está listo' })), el('div', { class: 'notice notice-error' }, icon('alert'), el('span', { text: rcloneInfo.error || '' })));
  }
  if (!conn || !conn.checkedAt) {
    return el(
      'div',
      { class: 'test-result' },
      el('div', { class: 'test-verdict idle' }, el('span', { class: 'lamp' }), el('span', { text: 'Sin comprobaciones todavía' })),
      el('p', { class: 'hint', text: conn && conn.configured === false ? 'Guarda tu cookie de TeraBox para activar la conexión.' : 'Pulsa «Probar conexión» para comprobar la sesión con TeraBox.' })
    );
  }
  if (conn.ok) {
    return el(
      'div',
      { class: 'test-result' },
      el('div', { class: 'test-verdict ok' }, el('span', { class: 'lamp ok' }), el('span', { text: 'Conexión correcta' })),
      el(
        'ul',
        { class: 'kv' },
        el('li', {}, el('span', { text: 'Latencia' }), el('strong', { text: fmtMs(conn.latencyMs) })),
        el('li', {}, el('span', { text: 'Comprobado' }), el('strong', { text: `${fmtRelative(conn.checkedAt)}`, title: fmtDateTime(conn.checkedAt) })),
        el('li', {}, el('span', { text: 'Cuota usada' }), el('strong', { text: conn.quota && conn.quota.total ? `${fmtBytes(conn.quota.used)} de ${fmtBytes(conn.quota.total)}` : '—' }))
      ),
      el('p', { class: 'hint', text: 'rclone pudo leer la cuota de tu cuenta. El punto WebDAV ya está listo para usarse.' })
    );
  }
  return el(
    'div',
    { class: 'test-result' },
    el('div', { class: 'test-verdict err' }, el('span', { class: 'lamp err' }), el('span', { text: 'No se pudo conectar' })),
    el('div', { class: 'notice notice-error' }, icon('alert'), el('span', { text: conn.error || 'TeraBox rechazó la sesión.' })),
    el('p', { class: 'hint', text: 'Revisa que la cookie ndus siga activa en terabox.com y que el dominio elegido cargue en tu red.' })
  );
}

function updateConnectionWidgets() {
  const oldBadge = document.getElementById('conn-badge');
  if (oldBadge) oldBadge.replaceWith(connBadge());
  const body = document.getElementById('test-panel-body');
  if (body) body.replaceChildren(renderTestBody());
  const connBadgeInSummary = document.querySelector('.conn-panel .badge');
  if (connBadgeInSummary && state.section === 'resumen') {
    const v = connView();
    connBadgeInSummary.className = `badge badge-${v.cls}`;
    connBadgeInSummary.replaceChildren(el('span', { class: `lamp ${v.cls}` }), el('span', { text: v.label }));
  }
}

// ---------------------------------------------------------------------------
// Actividad
// ---------------------------------------------------------------------------
const LOG_FILTERS = [
  { id: 'all', label: 'Todo' },
  { id: 'errors', label: 'Errores' },
  { id: 'dav', label: 'WebDAV' },
  { id: 'panel', label: 'Panel' },
];

function filterLogs() {
  const logs = state.logs || [];
  switch (state.logFilter) {
    case 'errors':
      return logs.filter((l) => (l.status && l.status >= 400) || l.level === 'error' || l.level === 'warn');
    case 'dav':
      return logs.filter((l) => l.source === 'dav');
    case 'panel':
      return logs.filter((l) => l.source !== 'dav');
    default:
      return logs;
  }
}

function renderActividad(view) {
  const chips = el('div', { class: 'chips', role: 'group', 'aria-label': 'Filtrar actividad' });
  for (const f of LOG_FILTERS) {
    chips.appendChild(
      el('button', {
        class: 'chip-btn' + (state.logFilter === f.id ? ' is-active' : ''),
        type: 'button',
        dataset: { filter: f.id },
        'aria-pressed': state.logFilter === f.id ? 'true' : 'false',
        text: f.label,
        onclick: () => {
          state.logFilter = f.id;
          renderActividadViewReplace();
        },
      })
    );
  }
  const refreshBtn = el('button', { class: 'btn btn-secondary btn-sm', type: 'button', onclick: async (ev) => { const b = ev.currentTarget; setBusy(b, true, 'Actualizando…'); await loadLogs(); setBusy(b, false); state.logSig = ''; softRerenderLogs(true); } }, icon('refresh'), el('span', { text: 'Actualizar' }));
  const panel = el(
    'section',
    { class: 'panel activity-full' },
    el('div', { class: 'toolbar' }, chips, el('div', { class: 'toolbar-right' }, el('span', { class: 'live' }, el('span', { class: 'lamp ok pulse' }), el('span', { text: 'En vivo' })), refreshBtn)),
    el('div', { class: 'log-table-wrap', id: 'log-body' }, renderLogBody())
  );
  view.appendChild(panel);
  state.logSig = logSignature();
}

function renderActividadViewReplace() {
  if (state.section !== 'actividad') return;
  const view = document.getElementById('view');
  if (!view) return;
  view.replaceChildren();
  renderActividad(view);
}

function logSignature() {
  const list = filterLogs();
  return JSON.stringify([state.logFilter, list.length, list[0] && list[0].id, list[0] && list[0].status, list[0] && list[0].message]);
}

function renderLogBody() {
  const list = filterLogs();
  if (!list.length) {
    return el('div', { class: 'empty-inline' }, icon('activity'), el('span', { text: state.logFilter === 'all' ? 'Aún no hay actividad registrada.' : 'No hay entradas para este filtro.' }));
  }
  const rows = list.map((log) => {
    const isErr = (log.status && log.status >= 500) || log.level === 'error';
    const src = log.source === 'dav' ? 'DAV' : log.source === 'panel' ? 'PANEL' : log.source === 'api' ? 'API' : 'SYS';
    const srcClass = log.source === 'dav' ? 'src-dav' : log.source === 'panel' || log.source === 'api' ? 'src-panel' : '';
    return el(
      'tr',
      { class: isErr ? 'is-error' : '' },
      el('td', { class: 'log-time', text: fmtTime(log.t), title: fmtDateTime(log.t) }),
      el('td', {}, el('span', { class: `src-badge ${srcClass}`, text: src })),
      el('td', {}, el('span', { class: 'method-badge' + (log.method ? '' : ' is-empty'), text: log.method || '—' })),
      el('td', { class: 'log-path' + (!log.path ? ' is-empty' : ''), text: log.path || '—' }),
      el('td', {}, el('span', { class: `status-chip ${statusClass(log.status)}` + (log.status === null || log.status === undefined ? ' is-empty' : ''), text: statusLabel(log.status) })),
      el('td', { class: 'log-time', text: log.ms === null || log.ms === undefined ? '—' : fmtMs(log.ms) }),
      el('td', { class: 'log-msg', text: log.message || '' })
    );
  });
  return el(
    'table',
    { class: 'log-table' },
    el('thead', {}, el('tr', {}, el('th', { text: 'Hora' }), el('th', { text: 'Origen' }), el('th', { text: 'Método' }), el('th', { text: 'Ruta' }), el('th', { text: 'Estado' }), el('th', { text: 'Duración' }), el('th', { text: 'Mensaje' }))),
    el('tbody', {}, rows)
  );
}

function softRerenderLogs(force = false) {
  if (state.section !== 'actividad') return;
  const sig = logSignature();
  if (!force && sig === state.logSig) return;
  const body = document.getElementById('log-body');
  if (!body) return;
  body.replaceChildren(renderLogBody());
  state.logSig = sig;
}

// ---------------------------------------------------------------------------
// Ajustes
// ---------------------------------------------------------------------------
function renderAjustes(view) {
  const cfg = state.config || { auth: {}, site: {}, remote: {} };
  const auth = cfg.auth || {};
  const site = cfg.site || {};
  const remote = cfg.remote || {};
  const st = state.status;
  const rcloneInfo = st && st.rclone;
  const app = (st && st.app) || {};

  // --- Credenciales ---
  const userInput = el('input', { type: 'text', id: 'set-user', value: auth.user || '', autocomplete: 'username', spellcheck: 'false', maxlength: 32 });
  const currentInput = el('input', { type: 'password', id: 'set-current', placeholder: 'Tu contraseña actual', autocomplete: 'current-password' });
  const newInput = el('input', { type: 'password', id: 'set-new', placeholder: 'Mínimo 8 caracteres', autocomplete: 'new-password' });
  const repeatInput = el('input', { type: 'password', id: 'set-repeat', placeholder: 'Repite la contraseña nueva', autocomplete: 'new-password' });
  const passErrorText = el('span', {});
  const passError = el('div', { class: 'form-error', role: 'alert', hidden: true }, icon('alert'), passErrorText);
  const passBtn = el('button', { type: 'submit', class: 'btn btn-primary' }, icon('check'), el('span', { text: 'Actualizar credenciales' }));
  const passForm = el(
    'form',
    { class: 'panel col-6 form-panel', id: 'pass-form', novalidate: true },
    el('header', { class: 'panel-head' }, el('div', {}, el('h2', { text: 'Credenciales de acceso' }), el('p', { class: 'panel-sub', text: 'Se usan en el panel y en WebDAV (Basic auth).' }))),
    el('div', { class: 'field' }, el('label', { for: 'set-user', text: 'Usuario' }), userInput),
    el('div', { class: 'field' }, el('label', { for: 'set-current', text: 'Contraseña actual' }), currentInput),
    el(
      'div',
      { class: 'field-row' },
      el('div', { class: 'field' }, el('label', { for: 'set-new', text: 'Contraseña nueva' }), newInput),
      el('div', { class: 'field' }, el('label', { for: 'set-repeat', text: 'Repetir contraseña nueva' }), repeatInput)
    ),
    passError,
    el('div', { class: 'form-actions' }, passBtn),
    el('p', { class: 'hint', text: 'Al cambiarlas se cierran las demás sesiones del panel. Los clientes WebDAV deberán usar la contraseña nueva en su siguiente petición.' })
  );
  passForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    passError.hidden = true;
    const username = userInput.value.trim();
    const currentPassword = currentInput.value;
    const newPassword = newInput.value;
    const fail = (msg) => {
      passErrorText.textContent = msg;
      passError.hidden = false;
    };
    if (!username) return fail('Escribe un usuario.');
    if (!currentPassword) return fail('Escribe tu contraseña actual.');
    if (newPassword.length < 8) return fail('La contraseña nueva debe tener al menos 8 caracteres.');
    if (newPassword !== repeatInput.value) return fail('Las dos contraseñas nuevas no coinciden.');
    setBusy(passBtn, true, 'Actualizando…');
    try {
      const res = await api('/api/settings/password', { method: 'POST', body: { username, currentPassword, newPassword } });
      state.user = res.user || username;
      if (state.config) state.config.auth.user = state.user;
      showToast('Credenciales actualizadas.');
      updateChrome();
      renderAjustesViewReplace();
    } catch (err) {
      setBusy(passBtn, false);
      fail(err.message || 'No se pudieron actualizar las credenciales.');
    }
  });

  // --- Servidor ---
  const urlInput = el('input', { type: 'url', id: 'set-url', value: site.publicUrl || '', placeholder: 'https://vps.elioxy.us', spellcheck: 'false', autocomplete: 'off' });
  const siteErrorText = el('span', {});
  const siteError = el('div', { class: 'form-error', role: 'alert', hidden: true }, icon('alert'), siteErrorText);
  const siteBtn = el('button', { type: 'submit', class: 'btn btn-primary' }, icon('check'), el('span', { text: 'Guardar URL' }));
  const siteForm = el(
    'form',
    { class: 'panel form-panel', id: 'site-form', novalidate: true },
    el('header', { class: 'panel-head' }, el('div', {}, el('h2', { text: 'Servidor' }), el('p', { class: 'panel-sub', text: 'Dirección pública con la que se comparte el punto WebDAV.' }))),
    el('div', { class: 'field' }, el('label', { for: 'set-url', text: 'URL pública' }), urlInput, el('p', { class: 'hint', text: 'Se usa para mostrar y copiar la URL de WebDAV. Ejemplo: https://vps.elioxy.us' })),
    siteError,
    el('div', { class: 'form-actions' }, siteBtn),
    el(
      'ul',
      { class: 'kv' },
      el('li', {}, el('span', { text: 'Endpoint WebDAV' }), el('strong', { class: 'mono', text: webdavUrl() })),
      el('li', {}, el('span', { text: 'Remoto rclone' }), el('strong', { class: 'mono', text: `${remote.name || 'terabox'}:` })),
      el('li', {}, el('span', { text: 'Versión' }), el('strong', { text: app.version || '—' })),
      el('li', {}, el('span', { text: 'rclone' }), el('strong', { class: 'mono', text: rcloneInfo && rcloneInfo.version ? rcloneInfo.version : 'No disponible' })),
      el('li', {}, el('span', { text: 'Tiempo activo' }), el('strong', { text: app.uptime !== undefined ? fmtUptime(app.uptime) : '—' }))
    )
  );
  siteForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    siteError.hidden = true;
    setBusy(siteBtn, true, 'Guardando…');
    try {
      state.config = await api('/api/config', { method: 'PUT', body: { publicUrl: urlInput.value } });
      showToast('URL pública guardada.');
      updateChrome();
      renderAjustesViewReplace();
    } catch (err) {
      setBusy(siteBtn, false);
      siteErrorText.textContent = err.message || 'No se pudo guardar la URL.';
      siteError.hidden = false;
    }
  });

  const limits = el(
    'section',
    { class: 'panel limits-panel' },
    el('header', { class: 'panel-head' }, el('div', {}, el('h2', { text: 'Límites de TeraBox' }), el('p', { class: 'panel-sub', text: 'Lo que debes saber antes de montar tu unidad.' }))),
    el(
      'ul',
      { class: 'limits-list' },
      el('li', {}, icon('info'), el('span', { text: 'Tamaño máximo por archivo: 4 GB en cuentas gratuitas (128 GB en premium).' })),
      el('li', {}, icon('info'), el('span', { text: 'TeraBox no admite archivos vacíos de 0 bytes: la subida devolverá un error claro.' })),
      el('li', {}, icon('info'), el('span', { text: 'Copiar y mover se hace en los servidores de TeraBox. Las copias son asíncronas: si TeraBox está ocupado, reintenta en unos segundos.' })),
      el('li', {}, icon('info'), el('span', { text: 'Lo borrado va a la papelera de TeraBox, salvo que actives el borrado permanente en Conexión.' })),
      el('li', {}, icon('info'), el('span', { text: 'La velocidad de descarga depende de TeraBox (≈2 MB/s en cuentas gratuitas) y las subidas de tu conexión.' }))
    )
  );

  view.appendChild(el('div', { class: 'dash' }, passForm, el('div', { class: 'col-6 stack' }, siteForm, limits)));
}

function renderAjustesViewReplace() {
  if (state.section !== 'ajustes') return;
  const view = document.getElementById('view');
  if (!view) return;
  view.replaceChildren();
  renderAjustes(view);
}

// ---------------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------------
async function boot() {
  try {
    const res = await fetch('/api/me', { headers: { 'X-Requested-With': 'tbx-panel' }, credentials: 'same-origin' });
    if (res.ok) {
      const me = await res.json();
      state.user = me.user;
      await enterApp();
      return;
    }
  } catch {
    /* sin conexión: se muestra el formulario de acceso */
  }
  renderLogin();
}

boot();

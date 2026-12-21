// Minimal, dependency-free XML helpers for WebDAV request bodies.

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function splitName(name) {
  const idx = name.indexOf(':');
  if (idx === -1) return { prefix: '', local: name };
  return { prefix: name.slice(0, idx), local: name.slice(idx + 1) };
}

const TAG_RE = /<(\/?)([A-Za-z_][\w.:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;

// Return the top-level child elements of an XML fragment.
// Each item: { name, prefix, local, raw, inner, selfClosing }.
export function childrenOf(xml) {
  const src = String(xml || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  const out = [];
  let depth = 0;
  let cur = null;
  TAG_RE.lastIndex = 0;
  let m;
  while ((m = TAG_RE.exec(src))) {
    const [full, closing, name, _attrs, selfClose] = m;
    if (closing) {
      if (depth === 0 || !cur) continue;
      depth -= 1;
      if (depth === 0) {
        const end = m.index + full.length;
        const { prefix, local } = splitName(name);
        out.push({
          name,
          prefix,
          local,
          raw: src.slice(cur.start, end),
          inner: src.slice(cur.innerStart, m.index),
          selfClosing: false,
        });
        cur = null;
      }
      continue;
    }
    if (depth === 0) {
      const { prefix, local } = splitName(name);
      if (selfClose === '/') {
        out.push({ name, prefix, local, raw: full, inner: '', selfClosing: true });
      } else {
        cur = { start: m.index, innerStart: m.index + full.length, name };
        depth = 1;
      }
    } else if (selfClose !== '/') {
      depth += 1;
    }
  }
  return out;
}

// Convert plain text owner values to XML-safe text; keep already-tagged owner markup.
export function sanitizeOwnerXml(inner) {
  const text = String(inner || '').trim();
  if (!text) return '';
  if (!/<[A-Za-z_]/.test(text)) return escapeXml(text);
  // Strip processing instructions and comments from owner markup.
  return text.replace(/<\?[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '').slice(0, 4096);
}

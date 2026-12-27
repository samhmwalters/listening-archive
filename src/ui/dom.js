export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div'); if (cls.length) el.className = cls.join(' ');
  if (props && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const k in props || {}) { const v = props[k]; if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'style' && typeof v === 'object') for (const s in v) s.startsWith('--') ? el.style.setProperty(s, v[s]) : el.style[s] = v[s]; else if (k === 'class') el.className += ' ' + v; else if (k in el && !k.startsWith('aria') && k !== 'list' && k !== 'role' && k !== 'type' && k !== 'width' && k !== 'height') el[k] = v; else el.setAttribute(k, v === true ? '' : v); }
  add(el, kids); return el;
}
export function add(el, kids) { for (const k of kids.flat(5)) if (k !== null && k !== undefined && k !== false) el.append(k.nodeType ? k : String(k)); return el; }
export const clear = el => { el.replaceChildren(); return el; };
export const svg = (tag, a, ...k) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const x in a) e.setAttribute(x, a[x]); k.flat().forEach(c => c && e.append(c)); return e; };
const I = { play: 'M7 4.500v15l12-7.500z', pause: 'M6.500 5h4v14h-4zM13.500 5h4v14h-4z', x: 'M5.500 7l1.500-1.500 5 5 5-5L18.500 7l-5 5 5 5-1.500 1.500-5-5-5 5L5.500 17l5-5z', search: 'M10.500 4a6.500 6.500 0 1 0 3.900 11.700l4.200 4.200 1.400-1.400-4.200-4.200A6.500 6.500 0 0 0 10.500 4zm0 2a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9z', on: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM14.500 8.500v7a4 4 0 0 0 0-7zM14.500 5v1.900a5.300 5.300 0 0 1 0 10.200V19a7.200 7.200 0 0 0 0-14z', off: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15 9.400l1.100-1.100 2.100 2.200 2.200-2.200 1.100 1.100-2.200 2.200 2.200 2.100-1.100 1.100-2.200-2.200-2.100 2.200-1.100-1.100 2.200-2.100z', left: 'M15 5l1.500 1.500L11 12l5.500 5.500L15 19l-7-7z', right: 'M9 5L7.500 6.500 13 12l-5.500 5.500L9 19l7-7z', down: 'M5 9l1.500-1.500L12 13l5.500-5.500L19 9l-7 7z', up: 'M5 15l1.500 1.500L12 11l5.500 5.500L19 15l-7-7z', check: 'M9.500 17.500L4.500 12.500 6 11l3.500 3.500L18 6l1.500 1.500z', more: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z' };
export const icon = n => svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true', class: 'ic' }, svg('path', { d: I[n], fill: 'currentColor' }));
export const btn = (label, onclick, cls = '', p = {}) => h('button.btn' + (cls ? '.' + cls.replace(/ /g, '.') : ''), { type: 'button', onclick, ...p }, label);

// a cover that shows its colour at once and its picture when it arrives
export function cover(app, song, px = 64, cls = '') {
  const el = h('span.cover' + (cls ? '.' + cls : ''), { 'aria-hidden': 'true' }); el.style.background = app.catalog.css(song); if (px >= 300) { const S = app.A && app.A.songs[song]; if (S) { const [r, g, b] = app.catalog.colorOf(song); el.append(h('span.ct' + (r * .3 + g * .59 + b * .11 > 150 ? '.dk' : ''), h('b', S.n), h('i', app.A.artists[S.a].n))); } }
  const put = u => { if (!u || el.querySelector('img')) return; const im = new Image(); im.alt = ''; im.decoding = 'async'; im.loading = px <= 100 ? 'lazy' : 'eager'; im.onerror = () => im.remove(); im.src = app.sized(u, px * Math.min(2, devicePixelRatio || 1)); el.append(im); };
  ask(); return el;
  function ask() { const u = app.catalog.art(song); if (u) put(u); else if (app.catalog.on) { seen(el, () => app.catalog.want(song).then(u => put(u))); } }
}
let io; const jobs = new WeakMap();
export function seen(el, fn) { io ||= new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); const f = jobs.get(e.target); f && f(); } }), { rootMargin: '80px' }); jobs.set(el, fn); io.observe(el); }

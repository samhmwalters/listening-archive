// The small printed things a record shop is full of. Each one carries a single fact.
import gsap from 'gsap';
import { h, svg, cover, seen, btn } from '../ui/dom.js';
import { num } from '../data/archive.js';
import { asset } from './scene.js';
export const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// the same thing always hangs at the same slight angle
export const tilt = (s, k = 2.4) => { let n = 7; for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) >>> 0; return ((n % 1000) / 500 - 1) * k; };

// run something the first time an element comes into view
export function onsee(el, fn, margin = '0px 0px -18% 0px') { if (still) { fn(true); return el; } const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(false); } }, { rootMargin: margin }); io.observe(el); return el; }
// things arrive the way they would in the shop: dropped, slapped on, slid out
export function arrive(el, kind = 'drop', o = {}) {
  const t = o.items ? () => el.querySelectorAll(o.items) : () => el, from = { drop: { y: -46, rotation: '+=5', opacity: 0, duration: .75, ease: 'bounce.out' }, slap: { scale: 1.7, opacity: 0, rotation: '-=12', duration: .34, ease: 'power3.in' }, slide: { y: 60, opacity: 0, duration: .8, ease: 'power3.out' }, left: { x: -90, opacity: 0, rotation: '-=4', duration: .8, ease: 'power3.out' }, right: { x: 90, opacity: 0, rotation: '+=4', duration: .8, ease: 'power3.out' }, flip: { rotationY: 80, opacity: 0, transformOrigin: '0 50%', duration: .7, ease: 'power3.out' }, up: { yPercent: 105, duration: .8, ease: 'back.out(1.3)' } }[kind];
  return onsee(el, now => { if (now) return; const l = t(); gsap.from(l, { ...from, stagger: o.stagger ?? .06, delay: o.delay || 0, clearProps: 'transform,opacity', ...o.vars }); o.then && o.then(); }, o.margin);
}

// a round die-cut sticker with a scalloped edge
const burst = (n, r) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n - Math.PI / 2, q = i % 2 ? r : 50; d += (i ? 'L' : 'M') + (50 + q * Math.cos(a)).toFixed(2) + ' ' + (50 + q * Math.sin(a)).toFixed(2); } return d + 'Z'; };
export function sticker(lines, { shape = 'burst', c = '#E0402A', k = '#FFF6E4', size = 120, rot, cls = '' } = {}) {
  lines = [lines].flat(); const e = h('span.stk' + (cls ? '.' + cls : ''), { style: { '--c': c, '--k': k, width: size + 'px', height: size + 'px', '--sz': size + 'px', '--r': (rot ?? tilt(lines[0], 9)) + 'deg' } }, svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, shape === 'burst' ? svg('path', { d: burst(18, 45), fill: 'var(--c)', 'stroke-linejoin': 'round' }) : svg('circle', { cx: 50, cy: 50, r: 49, fill: 'var(--c)' }), svg('circle', { cx: 50, cy: 50, r: 40.5, fill: 'none', stroke: 'var(--k)', 'stroke-width': .9, opacity: .75 })), h('span.in', lines.map((l, i) => h(i === 0 || lines.length === 1 ? 'b' : 'small', { style: { '--n': Math.max(3.2, String(l).length) } }, l)))); return e;
}
// the little label out of a price gun
export const price = (text, sub) => h('span.price', sub && h('small', sub), h('b', text));
// a hand-written card. Text should be short
export const note = (...k) => { const o = k[0] && k[0].opt ? k.shift() : {}; return h('div.note' + (o.cls ? '.' + o.cls : ''), { style: { '--r': (o.rot ?? tilt(k.map(x => x && x.textContent || x).join('').slice(0, 30))) + 'deg' } }, o.pin !== false && pin(o.pin), k); };
export const pin = (c = 'red') => h('img.pin', { src: asset('pin-' + (c === true || !c ? 'red' : c)), alt: '', width: 44, height: 44, loading: 'lazy' });
export const tape = (n = 1) => Array.from({ length: n }, (_, i) => h('i.tape.t' + i, { 'aria-hidden': 'true' }));
// brown card on a string
export const swing = (head, ...k) => h('div.swing', { style: { '--r': tilt(head, 3) + 'deg' } }, h('i.hole', { 'aria-hidden': 'true' }), h('b', head), k);
// a record out of its sleeve
export function disc(app, song, { size, text, cls = '' } = {}) { const l = h('i.lab', { style: { background: song === undefined ? 'var(--c,#E0402A)' : app.catalog.css(song) } }, text && h('em', text)); if (song !== undefined) app.withArt(song, u => { l.style.backgroundImage = `url("${u}")`; }); return h('span.disc' + (cls ? '.' + cls : ''), { 'aria-hidden': 'true', style: size ? { width: size + 'px' } : null }, h('i.gr', { style: { backgroundImage: `url("${asset('vinyl')}")` } }), l); }
// a sleeve you can pick up: cover, edge wear, a record that peeps out, room for a sticker
export function sleeve(app, song, { px = 300, badge, onclick, label, kind = 'song', id, out = true, cls = '' } = {}) {
  const A = app.A, X = A.songs[song], b = h('button.slv' + (cls ? '.' + cls : ''), { type: 'button', 'aria-label': label || `${X.n} by ${A.artists[X.a].n}`, onclick: onclick || (() => app.open(kind, id ?? song)) }, out && disc(app, song), cover(app, song, px), badge); return b;
}
// one line of a list: place, cover, name, note, number
export function row(app, { rank, song, name, sub, val, onclick, bar }) { return h('button.row1', { type: 'button', onclick }, rank !== undefined && h('span.rk', rank), cover(app, song, 100), h('span.nm', h('b', name), sub && h('span', sub), bar !== undefined && h('i.rb', h('i', { style: { '--w': Math.max(1, bar * 100) + '%' } }))), val !== undefined && h('span.vl', val)); }

// numbers that roll like a till
export function roll(n, fmt = num) {
  const text = fmt(n), e = h('span.roll', { role: 'text', 'aria-label': text }); if (still || document.hidden) { e.textContent = text; return e; }
  [...text].forEach((c, i) => e.append(/\d/.test(c) ? h('span.dg', { 'aria-hidden': 'true' }, h('span.st', { style: { '--to': +c, '--i': i } }, Array.from({ length: 10 }, (_, d) => h('i', String(d))))) : h('span.sep', { 'aria-hidden': 'true' }, c))); onsee(e, () => requestAnimationFrame(() => e.classList.add('go')), '0px 0px -8% 0px'); return e;
}
// till roll. rows: [label, value, onclick]
export function receipt(title, rows, { foot, head } = {}) { return h('div.receipt', h('div.rc', h('div.rh', h('b', title), head && h('span', head)), rows.filter(Boolean).map(([l, v, go]) => h(go ? 'button.rl' : 'div.rl', { type: go ? 'button' : undefined, onclick: go }, h('span', l), h('i', { 'aria-hidden': 'true' }), h('b', v))), foot)); }
// headline, sentence, then the thing itself
export const head = (title, text, o = {}) => h('header.hd' + (o.cls ? '.' + o.cls : ''), h(o.h1 ? 'h1' : 'h2', title), text && h('p', text));
export const section = (kind, id, ...k) => h('section.band.' + kind, { id: id || undefined }, h('div.wrap', k));

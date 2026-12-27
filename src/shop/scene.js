// A photographed corner of the shop. The pictures were rendered ahead of time with every sign and sleeve left blank;
// this lays real covers and lettering onto the blanks, in perspective, under the light and shadow already in the picture.
import { h, seen } from '../ui/dom.js';
import S from './scenes.json' with { type: 'json' };
export const asset = n => new URL('shop/' + n + '.webp', document.baseURI).href;

// the matrix that carries a w by h box onto four corners (top left, top right, bottom right, bottom left)
export function warp(w, h, q) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map(v => +v.toFixed(7)).join()})`;
}

export class Scene {
  // fill(scene) is called once for the wide picture and again if the window turns into the tall one
  constructor(app, name, fill, { label = '', bar = true, max, lift = .18 } = {}) {
    this.app = app; this.lift = lift; this.name = name; this.fill = fill; this.bar = bar; this.max = max; this.off = [];
    this.set = h('div.set'); this.el = h('div.shop', { 'data-room': name, role: label ? 'group' : undefined, 'aria-label': label || undefined }, this.set);
    this._ro = new ResizeObserver(() => requestAnimationFrame(() => this.el.isConnected && this.fit())); this._ro.observe(this.el); this.fit();
  }
  get wideView() { const w = this.el.clientWidth || innerWidth; return w / innerHeight > 1.02 || w > 1100; }
  fit() {
    const w = this.el.clientWidth || innerWidth, mode = this.wideView ? 'wide' : 'tall', R = S[this.name][mode] || S[this.name].wide; if (mode !== this.mode) this.build(mode, R);
    const full = innerHeight - (this.bar ? this.app.barH : 0), H = Math.round(this.max ? this.max(w, full, mode) : mode === 'wide' ? Math.max(Math.min(full, w * R.h / R.w), w * R.h / R.w * .885, 400) : Math.min(w * R.h / R.w, Math.max(480, full * .92))), k = Math.max(w / R.w, H / R.h);
    this.k = k; this.el.style.height = H + 'px'; this.set.style.transform = `translate(${(w - R.w * k) / 2}px,${(H - R.h * k) * (mode === 'wide' ? this.lift : .25)}px) scale(${k})`; this.onfit && this.onfit(k);
  }
  build(mode, R) {
    this.mode = mode; this.R = R; this.off.forEach(f => f()); this.off = []; this.at = {}; this.set.replaceChildren(); this.set.style.width = R.w + 'px'; this.set.style.height = R.h + 'px'; const n = `${this.name}-${mode}`;
    this.img = h('img.pic', { src: asset(n), alt: '', width: R.w, height: R.h, decoding: 'async', fetchpriority: 'high' }); this.img.addEventListener('load', () => this.el.classList.add('in'), { once: true }); if (this.img.complete) this.el.classList.add('in');
    this.under = h('div.lay'); this.slots = h('div.lay.slots', R.mask ? { style: { '--m': `url("${asset(n + '-mask')}")` } } : null); this.over = h('div.lay.over'); this.set.append(this.img, this.under, this.slots, this.over);
    if (R.cat) this.cat = new Cat(this, n, R.cat); if (R.arm) this.arm = new Arm(this, n, R.arm); this.fill(this);
  }
  has(key) { return !!this.R.s[key]; }
  quad(key) { const s = this.R.s[key]; return s && s.map((v, i) => v * (i % 2 ? this.R.h : this.R.w)); }
  // put an element on a blank. over: true keeps it out of the shadows, for things that sit on top
  put(key, el, { w, h: hh, over, plain, grow = 0 } = {}) {
    let q = typeof key === 'string' ? this.quad(key) : key; if (!q) return null; const dist = (a, b) => Math.hypot(q[a * 2] - q[b * 2], q[a * 2 + 1] - q[b * 2 + 1]); w ||= Math.round((dist(0, 1) + dist(3, 2)) / 2); hh ||= Math.round((dist(0, 3) + dist(1, 2)) / 2);
    if (grow) { const cx = (q[0] + q[2] + q[4] + q[6]) / 4, cy = (q[1] + q[3] + q[5] + q[7]) / 4; q = q.map((v, i) => (i % 2 ? cy : cx) + (v - (i % 2 ? cy : cx)) * (1 + grow)); }
    const box = h('div.slot' + (over ? '.flat' : '') + (plain ? '.plain' : ''), { style: { width: w + 'px', height: hh + 'px', transform: warp(w, hh, q) } }, el); box.W = w; box.H = hh; (over ? this.over : this.slots).append(box); if (typeof key === 'string') this.at[key] = box; return box;
  }
  // an invisible button over something in the picture
  hot(key, label, onclick, o = {}) { const b = h('button.hot', { type: 'button', 'aria-label': label, title: o.title === undefined ? label : o.title, onclick }); this.put(key, b, { over: true, ...o }); return b; }
  // a box in picture fractions, for things that are not blanks
  box(x0, y0, x1, y1) { const { w, h: H } = this.R; return [x0 * w, y0 * H, x1 * w, y0 * H, x1 * w, y1 * H, x0 * w, y1 * H]; }
  rect(key) { return this.at[key] && this.at[key].getBoundingClientRect(); }
  gone() { this._ro.disconnect(); this.off.forEach(f => f()); this.off = []; }
}

// The shop cat. Six photographs of it: sitting, blinking, looking each way, looking down, and one ear turned.
class Cat {
  constructor(sc, n, r) {
    this.sc = sc; const { w, h: H } = sc.R, app = sc.app; this.f = {}; const st = { left: r[0] * w + 'px', top: r[1] * H + 'px', width: (r[2] - r[0]) * w + 'px', height: (r[3] - r[1]) * H + 'px' }; this.r = r;
    sc.img.addEventListener('load', () => setTimeout(() => ['shut', 'left', 'right', 'down', 'ear'].forEach(t => { const i = this.f[t] = h('img.pose', { src: asset(`${n}-cat-${t}`), alt: '', style: st }); sc.under.append(i); }), 350), { once: true });
    this.btn = h('button.hot.cat', { type: 'button', 'aria-label': 'Stroke the shop cat', onclick: () => this.poke() }); sc.put(sc.box(r[0] + .012, r[1] + .02, r[2] - .012, Math.min(.98, r[3])), this.btn, { over: true });
    let t; const later = f => { t = setTimeout(f, 2200 + Math.random() * 4200); }, idle = () => { if (!document.hidden && !this.busy && this.pose !== 'left' && this.pose !== 'right') { const q = Math.random(); if (q < .66) this.flash('shut', 130); else if (q < .8) this.flash('ear', 240); else this.flash(q < .9 ? 'left' : 'right', 1500); } later(idle); }; if (!app.reduced) later(idle);
    let last = 0; const mv = e => { const now = performance.now(); if (now - last < 160 || this.busy || app.reduced || e.pointerType === 'touch') return; last = now; const b = sc.set.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - (r[0] + r[2]) / 2, near = e.clientY < b.bottom && e.clientY > b.top; this.show(!near || Math.abs(x) < .1 ? null : x < 0 ? 'left' : 'right'); };
    sc.el.addEventListener('pointermove', mv); const lv = () => !this.busy && this.show(null); sc.el.addEventListener('pointerleave', lv); sc.off.push(() => { clearTimeout(t); clearTimeout(this.t); sc.el.removeEventListener('pointermove', mv); sc.el.removeEventListener('pointerleave', lv); });
  }
  show(p) { if (p === this.pose) return; for (const k in this.f) this.f[k].classList.toggle('on', k === p); this.pose = p; }
  flash(p, ms) { const was = this.pose; this.show(p); clearTimeout(this.t); this.t = setTimeout(() => this.show(was === p ? null : was), ms); }
  poke() {
    const { app } = this.sc; this.busy = true; clearTimeout(this.t); this.show('down'); this.n = (this.n || 0) + 1; this.n % 3 === 1 ? app.sound.play('meow', { vol: .5 }) : app.sound.play('purr', { vol: .8 }); const say = h('span.purr', { 'aria-hidden': 'true' }, this.n % 3 === 1 ? 'mrow' : this.n % 5 === 0 ? 'oi' : 'prrrr'), r = this.r, R = this.sc.R; say.style.left = (r[0] + r[2]) / 2 * R.w + 'px'; say.style.top = r[1] * R.h + 'px'; this.sc.over.append(say); setTimeout(() => say.remove(), 1700);
    this.t = setTimeout(() => { this.show('shut'); this.t = setTimeout(() => { this.show(null); this.busy = false; }, 1300); }, 420);
  }
}

// The tonearm: at rest, crossing over, and tracking in towards the label
class Arm {
  constructor(sc, n, r) { const { w, h: H } = sc.R; this.sc = sc; this.n = n; this.st = { left: r[0] * w + 'px', top: r[1] * H + 'px', width: (r[2] - r[0]) * w + 'px', height: (r[3] - r[1]) * H + 'px' }; this.i = 0; sc.off.push(() => { this.dead = true; }); }
  load() { return this.f ||= Promise.all(Array.from({ length: 10 }, (_, i) => new Promise(ok => { const im = h('img.pose.arm', { alt: '', style: this.st }); im.onload = () => ok(im); im.onerror = () => ok(im); im.src = asset(`${this.n}-arm-${i}`); this.sc.under.append(im); }))); }
  to(i) { if (!this.F || i === this.i) return; this.F.forEach((m, k) => m.classList.toggle('on', k === i && i > 0)); this.i = i; }
  async run(seq, ms) { this.F = await this.load(); const my = this.my = (this.my || 0) + 1; for (const i of seq) { if (my !== this.my || this.dead) return false; this.to(i); await new Promise(r => setTimeout(r, ms)); } return my === this.my; }
  drop() { return this.run(this.sc.app.reduced ? [5] : [1, 2, 3, 4, 5], 150); }
  track(p) { if (this.F && this.i >= 5) this.to(5 + Math.min(4, Math.floor(p * 5))); }
  lift() { if (this.i) return this.run(this.sc.app.reduced ? [0] : [3, 2, 1, 0], 130); }
}

/* ---- painted lettering ---- */
let cv; export function wide(text, font) { cv ||= document.createElement('canvas').getContext('2d'); cv.font = font; return cv.measureText(text).width; }
// letters painted straight onto a sign, as big as it will take
export function lettering(W, H, { main, over, under, level = 1 }, big = .135) {
  const F = "'Dela Gothic One'", pad = W * .035, small = Math.round(H * big), room = H - (over ? small * 1.5 : 0) - (under ? small * 1.62 : 0) - H * .1, size = Math.floor(Math.min((W - pad * 2) / wide(main, `100px ${F}`) * 96, room * .84)); const fitS = t => Math.min(small, (W - pad * 2) / (wide(t, "720 100px 'Archivo Variable'") * 1.13 + t.length * 3) * 98);
  const el = h('div.letters', { style: { padding: `0 ${pad}px` } }, over && h('span.lo', { style: { fontSize: fitS(over) + 'px' } }, over), h(level === 1 ? 'h1' : 'h2', { style: { fontSize: size + 'px', '--d': Math.max(2, size * .035) + 'px' } }, main), under && h('span.lu', { style: { fontSize: fitS(under) + 'px' } }, under));
  // measured again once the real typefaces are in, so nothing is ever cut off
  const refit = () => { if (!el.isConnected) return; for (const e of el.children) { const r = (W - pad * 1.6) / e.offsetWidth; if (r < 1) e.style.fontSize = parseFloat(e.style.fontSize) * r + 'px'; } }; requestAnimationFrame(refit); document.fonts.ready.then(() => requestAnimationFrame(refit)); return el;
}
export function sign(sc, o, key = 'sign') { const q = sc.quad(key); if (!q) return; const W = Math.round(q[2] - q[0]), H = Math.round(q[7] - q[1]); const t = sc.mode === 'tall'; return sc.put(key, lettering(W, H, t && o.tall ? { ...o, ...o.tall } : o, t ? .172 : .135), { w: W, h: H }); }
// a cover standing on a blank sleeve
export function face(sc, key, song, o = {}) { if (!sc.has(key) || song === undefined || song < 0) return null; const app = sc.app, S0 = app.A.songs[song]; const b = h('button.face', { type: 'button', 'aria-label': o.label || `${S0.n} by ${app.A.artists[S0.a].n}. Play a clip`, onclick: o.onclick || (() => app.select('song', song, { play: true })) }, app.cover(song, 300), o.sticker); return sc.put(key, b, o); }

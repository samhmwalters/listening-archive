// The one part of the shop that is live 3D: the bin you dig through. It is seen through the same lens
// as the photograph around it, so the sleeves stand in the real box.
import { WebGLRenderer, Scene, PerspectiveCamera, Mesh, BoxGeometry, MeshPhysicalMaterial, MeshStandardMaterial, DirectionalLight, HemisphereLight, SRGBColorSpace, TextureLoader, CanvasTexture, Color, PMREMGenerator, NoToneMapping, Float32BufferAttribute, Matrix4 } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const R = Math.PI / 180, N = 17;
export class Crate {
  constructor(app, { onchange, onpick }) {
    this.app = app; this.onchange = onchange; this.onpick = onpick; this.canvas = document.createElement('canvas'); this.canvas.className = 'crate'; this.r = new WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); this.r.toneMapping = NoToneMapping;
    this.scene = new Scene(); this.cam = new PerspectiveCamera(); this.cam.matrixAutoUpdate = true; const pm = new PMREMGenerator(this.r); this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .25; pm.dispose();
    const k = new DirectionalLight('#FFE6C4', 2.15); k.position.set(-1.5, 1.9, 1.7); const f = new DirectionalLight('#CFE0FF', .4); f.position.set(1.7, .8, 1.2); this.scene.add(k, f, new HemisphereLight('#FFF3E2', '#5b3a22', .62)); this.tex = new Map(); this.loader = new TextureLoader(); this.loader.setCrossOrigin('anonymous'); this.items = []; this.i = 0; this.pos = 0; this.v = 0; this.dirty = true; this.sleeves = [];
    let x0 = null, p0 = 0, moved = 0; const c = this.canvas; c.addEventListener('pointerdown', e => { x0 = [e.clientX, e.clientY]; p0 = this.i; moved = 0; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (!x0) return; const dx = x0[0] - e.clientX, dy = e.clientY - x0[1], d = Math.abs(dx) > Math.abs(dy) ? dx : e.pointerType === 'touch' ? 0 : dy; moved = Math.max(moved, Math.abs(d)); if (moved > 8) this.go(p0 + Math.round(d / 34)); }); const up = e => { if (x0 && moved < 8 && e.type === 'pointerup') this.press(e); x0 = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); this.w = (this.w || 0) + e.deltaX; if (Math.abs(this.w) > 40) { this.go(this.i + Math.sign(this.w)); this.w = 0; } }, { passive: false });
  }
  press(e) { const b = this.canvas.getBoundingClientRect(), y = (e.clientY - b.top) / b.height; if (y < this.topLine) this.go(this.i + 1); else this.onpick(this.i); }
  // stand in the photographer's shoes
  mount(sc) {
    const { cam, w, h, well } = sc.R, [bx, y0, d, , bh, kk] = well; this.sc = sc; this.w0 = well; this.size = .315 * kk; const f = cam.lens / 18, asp = w / h, [ax, ay, az] = cam.at, [sx, sy] = cam.shift; this.cam.position.set(ax, az, -ay); this.cam.updateMatrixWorld();
    const pr = (x, y, z) => { const D = y - ay; return [.5 + (f * (x - ax) / D - 2 * sx) / 2, .5 - (f * asp * (z - az) / D - 2 * sy * asp) / 2]; }, l = pr(bx - .36, y0, bh)[0], r = pr(bx + .36, y0, bh)[0], b = pr(bx, y0, bh + .001)[1], t = Math.max(0, pr(bx, y0 + .05, bh + .52)[1]); this.reg = [l, t, r, b]; const W = r - l, H = b - t, P = new Matrix4().set(f, 0, 2 * sx, 0, 0, f * asp, 2 * sy * asp, 0, 0, 0, -1.0202, -.20202, 0, 0, -1, 0), C = new Matrix4().set(1 / W, 0, 0, -(l + r - 1) / W, 0, 1 / H, 0, -(1 - t - b) / H, 0, 0, 1, 0, 0, 0, 0, 1);
    this.cam.projectionMatrix.multiplyMatrices(C, P); this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert(); this.topLine = (pr(bx, y0 + .1, bh * .1 + this.size)[1] - t) / H; Object.assign(this.canvas.style, { left: l * w + 'px', top: t * h + 'px', width: W * w + 'px', height: H * h + 'px' }); this.px = [W * w, H * h]; sc.over.prepend(this.canvas); this.build(); this.fit(sc.k);
  }
  fit(k) { const d = Math.min(2, devicePixelRatio || 1) * k, W = Math.round(this.px[0] * d), H = Math.round(this.px[1] * d); this.r.setSize(W, H, false); this.dirty = true; }
  build() {
    this.sleeves.forEach(s => this.scene.remove(s)); this.sleeves = []; const S = this.size, g = new BoxGeometry(S, S, .0045); g.translate(0, S / 2, 0); const p = g.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const v = .5 + .5 * Math.min(1, p.getY(i) / S * 1.1 + .1); col.push(v, v, v); } g.setAttribute('color', new Float32BufferAttribute(col, 3)); const edge = new MeshStandardMaterial({ color: '#d9d4c8', roughness: .8, vertexColors: true });
    for (let j = 0; j < N + 1; j++) { const front = new MeshPhysicalMaterial({ roughness: .7, specularIntensity: .4, clearcoat: .14, clearcoatRoughness: .3, vertexColors: true }), m = new Mesh(g, [edge, edge, edge, edge, front, edge]); m.front = front; m.item = -1; this.sleeves.push(m); this.scene.add(m); }
  }
  // items: [{ song, a, b }]
  load(items, i = 0) { this.items = items; this.i = Math.max(0, Math.min(items.length - 1, i)); this.pos = this.i - (this.app.reduced ? 0 : 5); this.sleeves.forEach(s => { s.item = -1; }); this.dirty = true; this.onchange(this.i); }
  go(i) { i = Math.max(0, Math.min(this.items.length - 1, i)); if (i === this.i) return; if (Math.abs(i - this.pos) > 24) this.pos = i - Math.sign(i - this.pos) * 9; this.i = i; this.dirty = true; this.app.sound.play('slide', { vol: .5, rate: .85 + Math.random() * .3 }); this.onchange(i); }
  skin(m, it) {
    const { app } = this, x = this.items[it]; m.item = it; const url = app.catalog.art(x.song, 600), key = url || 'n' + x.song + x.a; let t = this.tex.get(key); m.key = key; if (!t) {
      if (url) { t = this.loader.load(url, () => { t.ok = true; if (m.key === key) { m.front.map = t; m.front.color.set('#fff'); m.front.needsUpdate = true; } this.dirty = true; }, undefined, () => {}); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; } else { t = this.plain(x); t.ok = true; if (!m.asked) { m.asked = true; app.catalog.want(x.song).then(() => { m.asked = false; if (m.item === it) { m.item = -1; this.dirty = true; } }).catch(() => {}); } }
      this.tex.set(key, t); if (this.tex.size > 140) { const [k0, t0] = this.tex.entries().next().value; if (!this.sleeves.some(s => s.key === k0)) { t0.dispose(); this.tex.delete(k0); } }
    } if (t.ok) { m.front.map = t; m.front.color.set('#fff'); } else { m.front.map = null; m.front.color = new Color(app.catalog.css(x.song).replace(/ /g, ',').replace('rgb(', 'rgb(')); } m.front.needsUpdate = true;
  }
  plain(x) { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 300; q.fillStyle = this.app.catalog.css(x.song); q.fillRect(0, 0, 300, 300); q.fillStyle = '#fff'; q.shadowColor = '#0008'; q.shadowBlur = 6; let f = 44; const w = String(x.a).split(' '); const wrap = () => { q.font = `400 ${f}px 'Dela Gothic One'`; const L = ['']; w.forEach(z => { const t = (L[L.length - 1] + ' ' + z).trim(); if (q.measureText(t).width > 260 && L[L.length - 1]) L.push(z); else L[L.length - 1] = t; }); return L; }; let L = wrap(); while (f > 18 && (L.length > 4 || L.some(t => q.measureText(t).width > 260))) { f -= 4; L = wrap(); } L.forEach((t, i) => q.fillText(t, 20, 30 + f * (i + 1) * 1.06)); q.font = "600 20px 'Archivo Variable'"; q.fillText(String(x.b || '').slice(0, 28), 20, 278); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; }
  tick(dt) {
    if (!this.sc || !this.items.length) return; const d = this.i - this.pos; if (Math.abs(d) > .0008) { this.pos += this.app.reduced ? d : d * Math.min(1, dt * 9); this.dirty = true; } else if (d) { this.pos = this.i; this.dirty = true; } if (!this.dirty) return; this.dirty = false;
    const [bx, y0, depth, , , ] = this.w0, S = this.size, first = Math.max(0, Math.floor(this.pos)), gap = Math.min(.024, (depth - .17) / N), ease = t => t * t * (3 - 2 * t);
    for (let q = 0; q < this.sleeves.length; q++) {
      const it = first + ((q - first % this.sleeves.length) + this.sleeves.length) % this.sleeves.length, m = this.sleeves[q]; if (it >= this.items.length) { m.visible = false; continue; } m.visible = true; if (m.item !== it) this.skin(m, it); const t = it - this.pos, j = ((it * 73) % 17) / 17 - .5;
      if (t < 0) { const p = ease(Math.min(1, -t)); m.position.set(bx + j * .008, .012 + S * .15 * (1 - p) * .4 - p * .42, -(y0 + .095 - p * .05)); m.rotation.set(-R * (17 - p * 62), 0, R * j * 1.2); }
      else { const up = ease(Math.max(0, 1 - t)); m.position.set(bx + j * .012 * (1 - up), .008 + up * S * .06, -(y0 + .095 + Math.max(0, t) * gap)); m.rotation.set(-R * (17.5 - Math.min(t, N) * .12), R * j * .7 * (1 - up), R * j * 1.4 * (1 - up)); }
    }
    this.r.render(this.scene, this.cam);
  }
  gone() { this.tex.forEach(t => t.dispose()); this.r.dispose(); this.sc = null; }
}

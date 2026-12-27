// Sound in one place: real song clips, and the noises of a shop, which stay off until someone asks for them.
import * as store from '../data/store.js';
const SFX = { slide: ['card-slide-1', 'card-slide-2', 'card-slide-3', 'card-slide-4', 'card-slide-5', 'card-slide-6', 'card-slide-7'], place: ['card-place-1', 'card-place-2', 'card-place-3', 'card-place-4'], shove: ['card-shove-1', 'card-shove-2', 'card-shove-3'], fan: ['card-fan-1', 'card-fan-2'], shuffle: ['card-shuffle'], flip: ['book-flip-1', 'book-flip-2', 'book-flip-3'], tear: ['tear-1', 'tear-2'], rip: ['tear-3'], paper: ['paper-1', 'paper-2', 'paper-3'], poster: ['poster-1', 'poster-2'], meow: ['meow-1', 'meow-2'], purr: ['purr-1'], switch: ['switch-1'], click: ['click-1', 'click-2'], tape: ['tape-1', 'tape-2'], drop: ['drop-1'], print: ['print-1', 'print-2', 'print-3'], printend: ['printend-1'], drawer: ['drawer-1'], shut: ['shut-1'], ding: ['ding-1'], key: ['key-1'], vcr: ['vcr-1'] };

export class Sound {
  constructor(app) { this.app = app; this.on = store.pref.get('sound', false); this.buf = {}; this.song = -1; this.state = 'idle'; this.token = 0; this.avg = .2; this.level = 0; this.lastTick = 0; }
  ctx() {
    if (!this.ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; const a = this.ac = new AC();
      this.fx = a.createGain(); this.fx.gain.value = .55; this.fx.connect(a.destination);
      this.mg = a.createGain(); this.mg.gain.value = 0; this.an = a.createAnalyser(); this.an.fftSize = 1024; this.an.smoothingTimeConstant = .55; this.mg.connect(this.an); this.an.connect(a.destination); this.bins = new Uint8Array(this.an.frequencyBinCount);
    }
    if (this.ac.state === 'suspended') this.ac.resume().catch(() => {}); return this.ac;
  }
  toggle(v = !this.on) { this.on = v; store.pref.set('sound', v); if (v) { this.ctx(); this.load().then(() => this.play('switch', { vol: .7 })); } this.app.emit('sound'); }
  load() {
    return this._load ||= Promise.all(Object.values(SFX).flat().map(async n => { try { const r = await fetch(new URL('sfx/' + n + '.mp3', document.baseURI)); this.buf[n] = await this.ctx().decodeAudioData(await r.arrayBuffer()); } catch { /* a missing noise is not a problem */ } }));
  }
  play(kind, { vol = 1, rate = 1, pan = 0 } = {}) {
    if (!this.on || !this.ctx()) return; if (!this._load) this.load(); const l = SFX[kind], b = this.buf[l[Math.random() * l.length | 0]]; if (!b) return;
    const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (.94 + Math.random() * .12); g.gain.value = vol; s.connect(g); if (this.ac.createStereoPanner) { const p = this.ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.fx); } else g.connect(this.fx); s.start();
  }
  tick(vol = .35) { const n = performance.now(); if (n - this.lastTick < 45) return; this.lastTick = n; this.play('slide', { vol, rate: 1.5 }); }
  // a short note for right answers and countdowns, tuned so a run climbs a scale
  note(step = 0, { type = 'triangle', vol = .16, len = .22 } = {}) { if (!this.on || !this.ctx()) return; const t = this.ac.currentTime, o = this.ac.createOscillator(), g = this.ac.createGain(), sc = [0, 2, 4, 7, 9]; o.type = type; o.frequency.value = 261.6 * Math.pow(2, (sc[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + len + .03); }
  thud(vol = .5) { if (!this.on || !this.ctx()) return; const t = this.ac.currentTime, o = this.ac.createOscillator(), g = this.ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + .16); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + .32); this.play('place', { vol: vol * 1.2, rate: .7 }); }

  // dust in the groove, under a clip, only when sound effects are on
  _dust(on) {
    if (this.dust) { const d = this.dust; this.dust = null; d.g.gain.linearRampToValueAtTime(0, this.ac.currentTime + .25); setTimeout(() => d.s.stop(), 320); } if (!on || !this.on) return; const a = this.ac;
    if (!this.dustBuf) { const L = a.sampleRate * 5, b = this.dustBuf = a.createBuffer(1, L, a.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < L; i++) { q += ((Math.random() * 2 - 1) - q) * .2; d[i] = q * .018; } for (let k = 0; k < 70; k++) { const at = Math.random() * (L - 400) | 0, amp = .12 + Math.pow(Math.random(), 4) * .8, len = 20 + Math.random() * 90; for (let j = 0; j < len; j++) d[at + j] += (Math.random() * 2 - 1) * amp * Math.exp(-j / len * 5); } }
    const s = a.createBufferSource(), g = a.createGain(); s.buffer = this.dustBuf; s.loop = true; g.gain.value = .16; s.connect(g); g.connect(this.fx); s.start(); this.dust = { s, g };
  }
  // the speed of the record is the speed of the song
  rateTo(r, ms = 260) { this.rate = r; clearInterval(this._rt); const c = this.cur; if (!c) return; const f = c.el.playbackRate, t0 = performance.now(); this._rt = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); try { c.el.playbackRate = Math.max(.07, f + (r - f) * k); } catch { /* out of range */ } if (k >= 1) clearInterval(this._rt); }, 16); }
  powerDown() { if (!this.playing) return; this.rateTo(.07, 900); setTimeout(() => { this.rate = 1; this.stop(.05); }, 920); }
  scratch(v) { const c = this.cur; if (v === null) { this.rateTo(1, 420); return; } if (!c || !this.playing) { if (Math.abs(v) > 1) this.tick(.18); return; } clearInterval(this._rt); try { c.el.playbackRate = Math.max(.07, Math.min(3, Math.abs(v) * 1.1)); } catch { /* out of range */ } }

  /* ---- clips ---- */
  async clip(song, { from = 0, len = 0, vol = .85, fade = .25 } = {}) {
    const my = ++this.token; if (!this.ctx()) return 'none'; this.song = song; this._state('finding'); const info = await this.app.catalog.clip(song).catch(() => null); if (my !== this.token) return 'stale';
    if (!info || !info.p) { this._drop(); this._state('none'); return 'none'; } return this._run(my, info.p, { from, len, vol, fade });
  }
  // a clip that is not of a song in this archive
  clipUrl(url, { from = 0, len = 0, vol = .85, fade = .25 } = {}) { const my = ++this.token; if (!url || !this.ctx()) return Promise.resolve('none'); this.song = undefined; this._state('finding'); return this._run(my, url, { from, len, vol, fade }); }
  async _run(my, url, { from, len, vol, fade }) {
    const el = new Audio(); el.crossOrigin = 'anonymous'; el.preload = 'auto'; el.src = url; el.preservesPitch = false; el.playbackRate = this.rate || 1; const node = this.ac.createMediaElementSource(el), g = this.ac.createGain(); g.gain.value = 0; node.connect(g); g.connect(this.mg); this.mg.gain.value = 1;
    try { if (from) { await new Promise((ok, no) => { el.onloadedmetadata = ok; el.onerror = no; setTimeout(no, 9000); }); el.currentTime = from; } await el.play(); } catch (e) { if (my !== this.token) return 'stale'; this._drop(); this._state(e && e.name === 'NotAllowedError' ? 'blocked' : 'none'); return e && e.name === 'NotAllowedError' ? 'blocked' : 'none'; }
    if (my !== this.token) { el.pause(); return 'stale'; } this._drop(); this.avg = .5; this.peak = .02; this.cur = { el, g }; const t = this.ac.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + fade); this._dust(true);
    el.onended = () => { if (my === this.token) { this._dust(false); this._state('ended'); } }; if (len) this.stopAt = setTimeout(() => { if (my === this.token) this.stop(.08); }, len * 1000); this._state('playing'); return 'ok';
  }
  _drop(f = .3) { clearTimeout(this.stopAt); if (this.dust) this._dust(false); const c = this.cur; this.cur = null; if (!c) return; const t = this.ac.currentTime; c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + f); setTimeout(() => { c.el.pause(); c.el.src = ''; }, f * 1000 + 60); }
  stop(f = .3) { this.token++; this._drop(f); this._state('idle'); }
  get playing() { return this.state === 'playing'; }
  get progress() { const c = this.cur; return c && c.el.duration ? c.el.currentTime / c.el.duration : 0; }
  _state(s) { this.state = s; this.app.emit('clip', s, this.song); }
  // how hard the drums are hitting right now, 0 to 1
  beat() {
    if (!this.cur || !this.an || this.state !== 'playing') return 0; this.an.getByteFrequencyData(this.bins); let s = 0; for (let i = 1; i < 7; i++) s += this.bins[i]; s /= 6 * 255; this.avg += (s - this.avg) * .045; const d = s - this.avg; this.peak = Math.max(d, (this.peak || .02) * .994, .015); this.level = s; return Math.min(1, Math.max(0, d / this.peak - .12) * 1.14);
  }
}

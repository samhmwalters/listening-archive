// Covers, clips, genres and song lengths. Apple answers for up to 200 songs by an artist at once, so it goes first;
// Spotify's public cover lookup fills gaps, slowly, because it refuses anyone in a hurry.
import { fold } from '../data/archive.js';
import * as store from '../data/store.js';
const TILE = 64;

const PRINT = ['#C9412B', '#E0A23B', '#EBD6AE', '#2C6660', '#213F5C', '#7B2F4C', '#EFE8DB', '#262423', '#B9694A', '#57836C', '#93A9B4', '#D9767A', '#46627F', '#A9A181', '#6A5673', '#35506B', '#8C1C2B', '#D4B483'].map(h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; });
export const plain = s => fold(s).replace(/\s*[([](feat|ft|with|from|prod)[^)\]]*[)\]]/g, '').replace(/\s*[([][^)\]]*(remaster|version|edit|mix|deluxe|edition|mono|stereo|live|bonus|explicit)[^)\]]*[)\]]/g, '').replace(/\s+-\s+.*$/, '').replace(/\s+(feat|ft)\.? .*$/, '').replace(/[^\p{L}\p{N}]+/gu, '') || fold(s);
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

class Queue {                                                 // a polite queue: a burst to begin with, then a steady drip. A few turns are always held back for whatever you just pressed
  constructor(burst, every) { this.tokens = this.burst = burst; this.every = every; this.jobs = []; this.pauseUntil = 0; this.last = Date.now(); this.active = 0; this.back = 45000; }
  add(run, urgent) { return new Promise((ok, no) => { this.jobs[urgent ? 'unshift' : 'push']({ run, ok, no, urgent }); if (urgent) { clearTimeout(this.timer); this.timer = null; } this.pump(); }); }
  pump() {
    if (this.timer) return; const now = Date.now();
    this.tokens = Math.min(this.burst, this.tokens + (now - this.last) / this.every); this.last = now;
    while (this.jobs.length && this.tokens >= (this.jobs[0].urgent ? 1 : Math.min(5, this.burst - 1)) && this.active < 5 && now >= this.pauseUntil) {
      this.tokens--; const j = this.jobs.shift(); this.active++;
      j.run().then(j.ok, e => { if (e && e.busy) { this.pauseUntil = Date.now() + this.back; this.back = Math.min(this.back * 2, 9e5); } j.no(e); }).finally(() => { this.active--; this.pump(); });
    }
    if (this.jobs.length) this.timer = setTimeout(() => { this.timer = null; this.pump(); }, Math.max(120, Math.min(this.every, 1500)));
  }
}
const busy = s => Object.assign(new Error('busy ' + s), { busy: s === 403 || s === 429 || s === 503 });

export class Catalog {
  constructor(app) { this.app = app; this.apple = new Queue(14, 3200); this.spot = new Queue(24, 1600); this.on = store.pref.get('covers', true); this.gen = 0; }

  attach(A) {
    this.A = A; const g = ++this.gen; this.layers = 420; const S = A.songs, by = new Map(), groups = this.groups = []; this.groupOf = new Int32Array(S.length);
    S.forEach((s, i) => { const k = s.al >= 0 ? 'a' + s.al : 's' + i; let q = by.get(k); if (q === undefined) { q = groups.length; by.set(k, q); groups.push({ a: s.a, n: s.al >= 0 ? A.albums[s.al].n : s.n, song: i, c: 0, songs: [] }); } groups[q].c += s.c; if (groups[q].songs.length < 40) groups[q].songs.push(i); this.groupOf[i] = q; });
    [...groups.keys()].sort((x, y) => groups[y].c - groups[x].c).forEach((q, r) => { groups[q].rank = r; });
    this.byArtist = new Map(); groups.forEach((q, i) => { let l = this.byArtist.get(q.a); if (!l) this.byArtist.set(q.a, l = []); l.push(i); });
    for (const q of groups) { const h = hash(A.artists[q.a].n), base = PRINT[h % PRINT.length], alt = PRINT[(h >>> 8) % PRINT.length], t = (hash(q.n) % 100) / 100, c = t > .72 ? alt : base, k = .86 + (hash(q.n + 'k') % 28) / 100; q.col = c.map(v => Math.min(255, v * k)); }
    this.info = new Map(); this.done = new Set(); this._dirty = true; this.paint();
    if (this.on) this.run(g);
  }
  colorOf(song) { return this.groups[this.groupOf[song]].col; }
  css(song) { const c = this.colorOf(song); return `rgb(${c.map(v => v | 0).join(' ')})`; }
  art(song, px = 300) { if (!this.groups[this.groupOf[song]]) return ''; const u = this.groups[this.groupOf[song]].u || (this.info.get(song) || {}).u; return u ? size(u, px) : null; }
  paint() { if (!this._dirty) return; this._dirty = false; this.app.emit('colors'); }

  async run(g) {
    const A = this.A, live = () => g === this.gen && this.on;
    const fp = this.fp = A.nReal + '.' + A.nSongs, kept = { ...(this.seed && this.seed.fp === fp ? this.seed.r : {}), ...(await store.get('v1', 'cat') || {}) }; if (!live()) return; this.kept = kept;
    for (const [k, v] of Object.entries(kept)) { const a = this._artist(k); if (a >= 0) { if (v.f === fp) this.done.add(a); this._apply(a, v); } }
    this.timer && clearInterval(this.timer); this.timer = setInterval(() => { if (!live()) return clearInterval(this.timer); this.paint(); if (this._save) { this._save = false; store.set('v1', this.kept, 'cat'); } }, 700);
    const top = Math.min(A.artists.length, 260), first = [...this.groups.keys()].sort((x, y) => this.groups[x].rank - this.groups[y].rank);
    // the biggest covers straight from Spotify while Apple works through the artists
    first.slice(0, 22).forEach(q => this._spotify(q, g));
    (async () => { for (let a = 0; a < top && live(); a++) { if (!A.artists[a].c) break; await this.artist(a).catch(e => e.busy ? sleep(8000) : 0); if (a > 12) await sleep(150); }
      for (const q of first.slice(0, this.layers)) { if (!live()) return; if (!this.groups[q].u && !this.groups[q].tried) await this._spotify(q, g).catch(() => {}); if (Date.now() < this.spot.pauseUntil) await sleep(30000); } })();
  }
  _artist(k) { if (!this._names) { this._names = new Map(); } if (this._namesFor !== this.A) { this._namesFor = this.A; this._names.clear(); this.A.artists.forEach((a, i) => { const f = fold(a.n); if (!this._names.has(f)) this._names.set(f, i); }); } const i = this._names.get(k); return i === undefined ? -1 : i; }

  artist(a, urgent) {                                         // everything Apple knows about one artist's songs
    if (this.done.has(a)) return Promise.resolve(true); const p = this._going || (this._going = new Map()); if (p.has(a)) return p.get(a);
    const name = this.A.artists[a].n, A = this.A, g = this.gen;
    const job = this.apple.add(async () => {
      const r = await fetch('https://itunes.apple.com/search?media=music&entity=song&attribute=artistTerm&limit=200&country=GB&term=' + encodeURIComponent(name)); if (!r.ok) throw busy(r.status);
      return (await r.json()).results || [];
    }, urgent).then(list => {
      p.delete(a); if (g !== this.gen) return false; this.done.add(a); const f = fold(name), songs = new Map(), albums = new Map();
      for (const x of list) { if (!x.artworkUrl100) continue; const af = fold(x.artistName || ''); if (!af.includes(f) && !f.includes(af)) continue; const t = plain(x.trackName || ''); if (!songs.has(t)) songs.set(t, []); songs.get(t).push(x); const al = plain(x.collectionName || ''); if (al && !albums.has(al)) albums.set(al, x.artworkUrl100); }
      const old = (this.kept || {})[fold(name)] || {}, rec = { s: { ...old.s }, a: { ...old.a }, f: this.fp };
      for (const q of this.byArtist.get(a) || []) {
        const G = this.groups[q], al = plain(G.n); if (albums.has(al)) rec.a[G.n] = short(albums.get(al));
        for (const s of G.songs) { const c = songs.get(plain(A.songs[s].n)); if (!c) continue; const x = c.find(y => plain(y.collectionName || '') === al) || c[0]; rec.s[A.songs[s].n] = [short(x.previewUrl || ''), x.primaryGenreName || '', +(x.releaseDate || '').slice(0, 4) || 0, x.trackTimeMillis || 0, short(x.artworkUrl100), x.trackId || 0]; if (!rec.a[G.n]) rec.a[G.n] = short(x.artworkUrl100); }
      }
      this._apply(a, rec); (this.kept ||= {})[fold(name)] = rec; this._save = true; this.app.emit && this.app.emit('catalog'); return true;
    }, e => { p.delete(a); throw e; });
    p.set(a, job); return job;
  }
  _apply(a, rec) {
    for (const q of this.byArtist.get(a) || []) {
      const G = this.groups[q]; if (rec.a[G.n]) this._cover(q, long(rec.a[G.n]));
      for (const s of G.songs) { const r = rec.s[this.A.songs[s].n]; if (r) this.info.set(s, { p: r[0] ? long(r[0]) : '', g: r[1], y: r[2], d: r[3], u: long(r[4]), id: r[5] }); }
    }
  }
  // anyone who asks while the answer is on its way waits for the same answer
  _spotify(q, g, urgent) { const G = this.groups[q]; return G.going ||= this._oembed(q, g, urgent).finally(() => { G.going = null; }); }
  async _oembed(q, g, urgent) {
    const G = this.groups[q], id = this.A.songs[G.song].id; if (!id || G.u || G.tried) return; G.tried = true;
    const j = await this.spot.add(async () => { const r = await fetch('https://open.spotify.com/oembed?url=https://open.spotify.com/track/' + id); if (!r.ok) throw busy(r.status); return r.json(); }, urgent).catch(e => { if (e.busy) G.tried = false; return null; });
    if (j && j.thumbnail_url && g === this.gen) this._cover(q, j.thumbnail_url);
  }
  _cover(q, url) {
    const G = this.groups[q]; if (G.u) return; G.u = url; if (G.rank >= this.layers) { if (G.rank < 6000) this._tint(q, url); return; }
    this._tint(q, url, G.rank);
  }
  _tint(q, url, layer) {
    this._pix = this._pix || { on: 0, list: [] }; this._pix.list.push([q, url, layer]); this._pix.list.length > 40 && this._pix.list.sort((a, b) => this.groups[b[0]].c - this.groups[a[0]].c).reverse(); this._next();
  }
  _next() {
    const P = this._pix; while (P.on < 8 && P.list.length) {
      const [q, url, layer] = P.list.shift(), im = new Image(), g = this.gen; P.on++; im.crossOrigin = 'anonymous'; im.decoding = 'async'; const end = () => { P.on--; this._next(); };
      im.onload = () => { if (g === this.gen) { const c = this._cv || (this._cv = document.createElement('canvas')); c.width = c.height = TILE; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, TILE, TILE); const d = x.getImageData(0, 0, TILE, TILE).data, G = this.groups[q]; G.col = vivid(d); this._dirty = true; } end(); };
      im.onerror = end; im.src = size(url, TILE);
    }
  }
  // one song's clip, looked up on its own if the artist search missed it
  async clip(song) {
    const have = this.info.get(song); if (have && have.p) return have; const s = this.A.songs[song], name = this.A.artists[s.a].n;
    if (have && have.none) return null;
    if (!this.done.has(s.a)) { await this.artist(s.a, true).catch(() => {}); const h = this.info.get(song); if (h && h.p) return h; }
    const list = await this.apple.add(async () => { const r = await fetch('https://itunes.apple.com/search?media=music&entity=song&limit=12&country=GB&term=' + encodeURIComponent(s.n.replace(/\s+-\s+.*$/, '').replace(/\(.*?\)/g, '') + ' ' + name)); if (!r.ok) throw busy(r.status); return (await r.json()).results || []; }, true).catch(() => null);
    if (!list) return null; const t = plain(s.n), f = fold(name), x = list.find(y => y.previewUrl && plain(y.trackName || '') === t && (fold(y.artistName).includes(f) || f.includes(fold(y.artistName))));
    if (!x) { this.info.set(song, { ...(have || {}), none: true }); return null; }
    const o = { p: x.previewUrl, g: x.primaryGenreName, y: +(x.releaseDate || '').slice(0, 4) || 0, d: x.trackTimeMillis || 0, u: x.artworkUrl100, id: x.trackId }; this.info.set(song, o); this._cover(this.groupOf[song], x.artworkUrl100);
    const rec = (this.kept ||= {})[fold(name)] ||= { s: {}, a: {} }; rec.s[s.n] = [short(o.p), o.g, o.y, o.d, short(o.u), o.id || 0]; this._save = true; return o;
  }
  // the same lookup by name alone, for songs that are not in this archive
  async lookup(title, artist) {
    if (!this.on) return null; const list = await this.apple.add(async () => { const r = await fetch('https://itunes.apple.com/search?media=music&entity=song&limit=8&country=GB&term=' + encodeURIComponent(title.replace(/\(.*?\)/g, '') + ' ' + artist)); if (!r.ok) throw busy(r.status); return (await r.json()).results || []; }, true).catch(() => []);
    const f = fold(artist); const x = list.find(y => fold(y.artistName).includes(f) || f.includes(fold(y.artistName))); return x ? { u: x.artworkUrl100, p: x.previewUrl } : null;
  }
  // the cover of a track from a diary, by Spotify's own number for it, then by name
  track(k, soon) {
    if (!this.on) return Promise.resolve(null); const m = this._tracks ||= new Map(), q = k.id || k.t + '\u0000' + k.a; if (m.has(q)) return m.get(q);
    const p = (async () => { if (k.id) { const j = await this.spot.add(async () => { const r = await fetch('https://open.spotify.com/oembed?url=https://open.spotify.com/track/' + k.id); if (!r.ok) throw busy(r.status); return r.json(); }, soon).catch(() => null); if (j && j.thumbnail_url) return j.thumbnail_url; } const r = await this.lookup(k.t, k.a); return r ? r.u : null; })(); m.set(q, p); p.then(u => { if (!u) m.delete(q); }); return p;
  }
  // just the cover, by the quickest way there is: for pictures, where nobody should be kept waiting
  async cover(song) { if (this.art(song) || !this.on) return this.art(song); await this._spotify(this.groupOf[song], this.gen, true).catch(() => {}); return this.art(song) || this.want(song); }
  // the best cover we can get for a song now, asking for it if needed
  async want(song) { const u = this.art(song); if (u || !this.on) return u; await this.clip(song).catch(() => {}); if (!this.art(song)) await this._spotify(this.groupOf[song], this.gen).catch(() => {}); return this.art(song); }
  genres() { let known = 0; const A = this.A, by = new Map(); for (const [s, i] of this.info) { if (!i.g) continue; const c = A.songs[s].c; known += c; by.set(i.g, (by.get(i.g) || 0) + c); } return { known: known / A.nReal, list: [...by].sort((a, b) => b[1] - a[1]) }; }
  toggle(on) { this.on = on; store.pref.set('covers', on); if (on) this.run(this.gen); }
}
const PRE = [['https://is1-ssl.mzstatic.com/image/thumb/', '1~'], ['https://audio-ssl.itunes.apple.com/itunes-assets/', 'p~'], ['https://i.scdn.co/image/', 's~']];
const short = u => { for (const [a, b] of PRE) if (u.startsWith(a)) return b + u.slice(a.length); return u; };
const long = u => { for (const [a, b] of PRE) if (u.startsWith(b)) return a + u.slice(b.length); return u; };
export function size(u, px) {
  if (u.includes('mzstatic')) return u.replace(/\/\d+x\d+bb/, `/${px <= 64 ? 64 : px <= 100 ? 100 : px <= 300 ? 300 : 600}x${px <= 64 ? 64 : px <= 100 ? 100 : px <= 300 ? 300 : 600}bb`);
  return u.replace(/ab67616d0000[0-9a-f]{4}/, px <= 64 ? 'ab67616d00004851' : px <= 300 ? 'ab67616d00001e02' : 'ab67616d0000b273');
}
// the colour you would name if someone asked what colour the sleeve is
function vivid(d) {
  const n = new Float32Array(512), r = new Float32Array(512), g = new Float32Array(512), b = new Float32Array(512);
  for (let i = 0; i < d.length; i += 16) { const k = (d[i] >> 5) << 6 | (d[i + 1] >> 5) << 3 | d[i + 2] >> 5; n[k]++; r[k] += d[i]; g[k] += d[i + 1]; b[k] += d[i + 2]; }
  let best = 0, bs = -1; for (let k = 0; k < 512; k++) { if (n[k] < 6) continue; const R = r[k] / n[k], G = g[k] / n[k], B = b[k] / n[k], mx = Math.max(R, G, B), mn = Math.min(R, G, B), s = mx ? (mx - mn) / mx : 0, v = mx / 255, sc = Math.pow(n[k], .62) * (.3 + s * 1.5 * Math.min(1, v * 1.6)) * (.45 + v * .7); if (sc > bs) { bs = sc; best = k; } }
  return n[best] ? [r[best] / n[best], g[best] / n[best], b[best] / n[best]] : [120, 110, 105];
}

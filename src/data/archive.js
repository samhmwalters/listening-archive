// Questions you can ask an archive. Everything here is a plain count over typed arrays.
import { F_SHUFFLE, F_OFFLINE, DEVICES } from './engine.js';

export const DAY = 86400;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const monthName = (m, short) => short ? MONTHS[m].slice(0, 3) : MONTHS[m];
export const ymd = day => { const d = new Date(day * DAY * 1000); return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()]; };
export const dayOf = (y, m, d) => Date.UTC(y, m, d) / 1000 / DAY;
export const weekday = day => (((day + 4) % 7) + 7) % 7;                 // 0 = Sunday
export const isoWeekday = day => (((day + 3) % 7) + 7) % 7;              // 0 = Monday
export const fmtDay = (day, o = {}) => {
  const [y, m, d] = ymd(day);
  return (o.wd ? WD[weekday(day)] + ' ' : '') + d + ' ' + monthName(m, o.short) + (o.year === false ? '' : ' ' + y);
};
export const isoDay = day => new Date(day * DAY * 1000).toISOString().slice(0, 10);
export const fmtTime = loc => { const s = ((loc % DAY) + DAY) % DAY; return String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0'); };
export const fmtHour = h => h === 0 ? 'midnight' : h === 12 ? 'midday' : h < 12 ? h + 'am' : (h - 12) + 'pm';
export const num = n => Math.round(n).toLocaleString('en-GB');
export const plural = (n, one, many) => num(n) + ' ' + (n === 1 ? one : many || one + 's');
export const hours = ms => { const h = ms / 3.6e6; return h >= 10 ? num(h) : h >= 1 ? (Math.round(h * 10) / 10).toString() : '0.' + Math.floor(h * 10); };
export const fmtDur = ms => {
  const m = Math.round(ms / 60000); if (m < 1) return Math.round(ms / 1000) + ' sec';
  if (m < 60) return m + ' min'; const h = Math.floor(m / 60); return h < 100 && m % 60 ? num(h) + ' h ' + (m % 60) + ' min' : num(h) + ' hours';
};
export const pct = (a, b, dp = 0) => b ? (100 * a / b).toFixed(dp) + '%' : '0%';

let regionNames; try { regionNames = new Intl.DisplayNames(['en-GB'], { type: 'region' }); } catch { /* older browser */ }
export const countryName = c => { if (!c || c === '??') return 'Unknown'; try { return regionNames ? regionNames.of(c) : c; } catch { return c; } };

export class Archive {
  constructor(raw) {
    Object.assign(this, raw);
    const n = this.nReal, loc = this.loc;
    this.day0 = Math.floor(loc[0] / DAY); this.day1 = Math.floor(loc[n - 1] / DAY); this.nDays = this.day1 - this.day0 + 1;
    const dc = this.dayCount = new Uint32Array(this.nDays), dm = this.dayMs = new Float64Array(this.nDays), df = this.dayFrom = new Uint32Array(this.nDays + 1);
    this.totalMs = 0;
    for (let i = 0; i < n; i++) { const d = Math.floor(loc[i] / DAY) - this.day0; dc[d]++; dm[d] += this.ms[i]; this.totalMs += this.ms[i]; }
    for (let d = 0; d < this.nDays; d++) df[d + 1] = df[d] + dc[d];
    this.y0 = ymd(this.day0)[0]; this.y1 = ymd(this.day1)[0];
    this.nSongs = this.songs.reduce((x, s) => x + (s.c > 0), 0); this.nArtists = this.artists.reduce((x, s) => x + (s.c > 0), 0);
    this.nAlbums = this.albums.reduce((x, s) => x + (s.c > 0), 0);
    this._cache = new Map();
  }
  memo(key, make) { let v = this._cache.get(key); if (v === undefined) { v = make(); this._cache.set(key, v); } return v; }

  dayAt(i) { return Math.floor(this.loc[i] / DAY); }
  range(fromDay, toDay) {                                   // plays between two days, inclusive
    const a = Math.max(0, Math.min(this.nDays, fromDay - this.day0)), b = Math.max(0, Math.min(this.nDays, toDay - this.day0 + 1));
    return [this.dayFrom[a], this.dayFrom[b]];
  }
  yearRange(y) { return this.range(dayOf(y, 0, 1), dayOf(y, 11, 31)); }

  tally(kind, from = 0, to = this.nReal) {
    return this.memo(`t${kind}${from}-${to}`, () => {
      const c = new Map(), S = this.songs;
      for (let i = from; i < to; i++) {
        const s = this.song[i], k = kind === 'song' ? s : kind === 'artist' ? S[s].a : S[s].al;
        if (k < 0) continue;
        let e = c.get(k); if (!e) c.set(k, e = { i: k, c: 0, ms: 0 }); e.c++; e.ms += this.ms[i];
      }
      return [...c.values()].sort((a, b) => b.c - a.c || b.ms - a.ms);
    });
  }

  years() {
    return this.memo('years', () => {
      const out = [], seenA = new Set(), seenS = new Set();
      for (let y = this.y0; y <= this.y1; y++) {
        const [from, to] = this.yearRange(y), months = new Array(12).fill(0), dev = new Array(DEVICES.length).fill(0);
        let ms = 0, newS = 0, shuffle = 0, night = 0; const firsts = new Map(), days = new Set();
        for (let i = from; i < to; i++) {
          const s = this.song[i], a = this.songs[s].a, d = this.dayAt(i); ms += this.ms[i]; months[ymd(d)[1]]++; dev[this.device[i]]++; days.add(d);
          if (this.flags[i] & F_SHUFFLE) shuffle++; if ((this.loc[i] % DAY) < 5 * 3600) night++;
          if (!seenS.has(s)) { seenS.add(s); newS++; }
          if (!seenA.has(a)) { seenA.add(a); firsts.set(a, 0); }
          if (firsts.has(a)) firsts.set(a, firsts.get(a) + 1);
        }
        out.push({ y, from, to, n: to - from, ms, months, dev, days: days.size, newSongs: newS, newArtists: firsts.size, shuffle, night,
          finds: [...firsts].sort((p, q) => q[1] - p[1]).slice(0, 5).map(([i, c]) => ({ i, c })) });
      }
      return out;
    });
  }

  week() {                                                   // [Monday..Sunday][hour]
    return this.memo('week', () => {
      const g = Array.from({ length: 7 }, () => new Array(24).fill(0));
      for (let i = 0; i < this.nReal; i++) g[isoWeekday(this.dayAt(i))][Math.floor((this.loc[i] % DAY) / 3600)]++;
      return g;
    });
  }

  streak() {
    return this.memo('streak', () => {
      let best = [0, 0], from = 0, run = 0;
      for (let d = 0; d < this.nDays; d++) { if (this.dayCount[d]) { if (!run) from = d; run++; if (run > best[1]) best = [from, run]; } else run = 0; }
      return { days: best[1], from: this.day0 + best[0], to: this.day0 + best[0] + best[1] - 1 };
    });
  }
  gap() {
    return this.memo('gap', () => {
      let best = [0, 0], from = 0, run = 0;
      for (let d = 0; d < this.nDays; d++) { if (!this.dayCount[d]) { if (!run) from = d; run++; if (run > best[1]) best = [from, run]; } else run = 0; }
      return { days: best[1], from: this.day0 + best[0], to: this.day0 + best[0] + best[1] - 1 };
    });
  }
  busiest() { return this.memo('busiest', () => { let b = 0; for (let d = 1; d < this.nDays; d++) if (this.dayCount[d] > this.dayCount[b]) b = d; return { day: this.day0 + b, n: this.dayCount[b], ms: this.dayMs[b] }; }); }

  sessions() {                                               // a sitting ends after 30 quiet minutes
    return this.memo('sessions', () => {
      const out = []; let from = 0;
      for (let i = 1; i <= this.nReal; i++) {
        if (i === this.nReal || this.loc[i] - (this.loc[i - 1] + this.ms[i - 1] / 1000) > 1800) {
          let ms = 0; for (let k = from; k < i; k++) ms += this.ms[k];
          out.push({ from, to: i, n: i - from, ms, day: this.dayAt(from), t0: this.loc[from], t1: this.loc[i - 1] + this.ms[i - 1] / 1000 }); from = i;
        }
      }
      return out;
    });
  }

  habits() {
    return this.memo('habits', () => {
      const n = this.nReal, N = this.n, h = { shuffle: 0, offline: 0, night: 0, ends: new Array(6).fill(0), briefEnds: new Array(6).fill(0), nextAll: 0, starts: new Array(7).fill(0), dev: new Array(DEVICES.length).fill(0), quick: 0, known: 0 };
      for (let i = 0; i < N; i++) {
        if (i < n) {
          if (this.flags[i] & F_SHUFFLE) h.shuffle++; if (this.flags[i] & F_OFFLINE) h.offline++; if (this.loc[i] % DAY < 5 * 3600) h.night++;
          h.ends[this.end[i]]++; h.starts[this.start[i]]++; h.dev[this.device[i]]++;
        } else { h.briefEnds[this.end[i]]++; if (this.ms[i] < 5000) h.quick++; }
        if (this.end[i] === 1) h.nextAll++; if (this.end[i] !== 5) h.known++;
      }
      return h;
    });
  }

  places() {
    return this.memo('places', () => {
      const m = new Map();
      for (let i = 0; i < this.nReal; i++) {
        const c = this.country[i]; if (this.countries[c] === '??') continue;
        let e = m.get(c); if (!e) m.set(c, e = { c, code: this.countries[c], n: 0, ms: 0, first: this.loc[i], last: 0, a: new Map(), days: new Set() });
        e.n++; e.ms += this.ms[i]; e.last = this.loc[i]; const a = this.songs[this.song[i]].a; e.a.set(a, (e.a.get(a) || 0) + 1); e.days.add(this.dayAt(i));
      }
      return [...m.values()].map(e => { const t = [...e.a].sort((x, y) => y[1] - x[1]).slice(0, 5); return { ...e, name: countryName(e.code), a: undefined, top: t.map(([i, c]) => ({ i, c })), days: e.days.size }; }).sort((x, y) => y.n - x.n);
    });
  }

  trips() {                                                  // stretches away from home, with the songs that went too
    return this.memo('trips', () => {
      const legs = []; let cur = null;
      for (let i = 0; i < this.nReal; i++) {
        const c = this.country[i];
        if (c === this.home || this.countries[c] === '??') { if (cur) { legs.push(cur); cur = null; } continue; }
        if (cur && cur.c === c) cur.to = i + 1; else { if (cur) legs.push(cur); cur = { c, from: i, to: i + 1 }; }
      }
      if (cur) legs.push(cur);
      const trips = [];
      for (const l of legs) {
        l.d0 = this.dayAt(l.from); l.d1 = this.dayAt(l.to - 1); l.n = l.to - l.from;
        const t = trips[trips.length - 1];
        // still the same trip if it carries on within five days without a proper stay at home between
        if (t && l.d0 - t.d1 <= 5 && l.from - t.to < 60) { const s = t.legs.find(x => x.c === l.c); if (s) { s.n += l.n; s.d1 = l.d1; } else t.legs.push({ ...l }); t.to = l.to; t.d1 = l.d1; t.n += l.n; }
        else trips.push({ from: l.from, to: l.to, d0: l.d0, d1: l.d1, n: l.n, legs: [{ ...l }] });
      }
      return trips.filter(t => t.n >= 12 && (t.d1 > t.d0 || t.n >= 40)).map(t => {
        const c = new Map(); let ms = 0;
        for (let i = t.from; i < t.to; i++) { if (this.country[i] === this.home) continue; const s = this.song[i]; c.set(s, (c.get(s) || 0) + 1); ms += this.ms[i]; }
        return { ...t, ms, days: t.d1 - t.d0 + 1, songs: [...c].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([i, n]) => ({ i, c: n })) };
      });
    });
  }

  playsOf(kind, id) {
    return this.memo(`p${kind}${id}`, () => {
      const out = [];
      if (kind === 'song') { for (let i = 0; i < this.nReal; i++) if (this.song[i] === id) out.push(i); }
      else { const k = kind === 'artist' ? 'a' : 'al'; for (let i = 0; i < this.nReal; i++) if (this.songs[this.song[i]][k] === id) out.push(i); }
      return out;
    });
  }

  dayPlays(day) { const [a, b] = this.range(day, day); return [a, b]; }
  onThisDay(m, d) {
    const out = [];
    for (let y = this.y1; y >= this.y0; y--) { const day = dayOf(y, m, d); if (ymd(day)[1] !== m || day < this.day0 || day > this.day1) continue; const n = this.dayCount[day - this.day0]; if (n) out.push({ day, n }); }
    return out;
  }

  stories() {
    return this.memo('stories', () => {
      const S = this.songs, n = this.nReal, at = new Map();
      for (let i = 0; i < n; i++) { const s = this.song[i]; let l = at.get(s); if (!l) at.set(s, l = []); l.push(i); }

      // obsessions: the most plays of one song inside any 30 days
      const obs = [];
      for (const [s, l] of at) {
        if (l.length < 12) continue; let j = 0, best = 0, bi = 0;
        for (let i = 0; i < l.length; i++) { while (this.loc[l[i]] - this.loc[l[j]] > 30 * DAY) j++; if (i - j + 1 > best) { best = i - j + 1; bi = j; } }
        if (best >= 12) obs.push({ s, n: best, from: l[bi], to: l[bi + best - 1], total: l.length });
      }
      obs.sort((a, b) => b.n - a.n);

      // loops: the same song again and again with nothing in between
      const loops = []; let from = 0;
      for (let i = 1; i <= n; i++) if (i === n || this.song[i] !== this.song[from] || this.loc[i] - this.loc[i - 1] > 7200) { if (i - from >= 4) loops.push({ s: this.song[from], n: i - from, from, to: i - 1 }); from = i; }
      loops.sort((a, b) => b.n - a.n);

      // comebacks: loved, dropped for ages, then loved again
      const back = [];
      for (const [s, l] of at) {
        if (l.length < 12) continue; let g = 0, gi = 0;
        for (let i = 1; i < l.length; i++) { const d = this.loc[l[i]] - this.loc[l[i - 1]]; if (d > g) { g = d; gi = i; } }
        const after = l.length - gi; if (g > 200 * DAY && gi >= 3 && after >= 6) back.push({ s, gap: Math.round(g / DAY), before: gi, after, i0: l[gi - 1], i1: l[gi], score: Math.min(gi, 20) * Math.min(after, 40) * g });
      }
      back.sort((a, b) => b.score - a.score);

      // left behind: artists who mattered, then nothing
      const left = []; const last = this.loc[n - 1];
      this.artists.forEach((a, i) => { if (a.c >= 60 && last - a.l > 300 * DAY) left.push({ a: i, n: a.c, last: a.l, days: Math.round((last - a.l) / DAY) }); });
      left.sort((a, b) => b.n - a.n);

      // companions: the song that turned up in the most separate months
      const loyal = [];
      for (const [s, l] of at) { if (l.length < 12) continue; const m = new Set(); for (const i of l) { const [y, mo] = ymd(this.dayAt(i)); m.add(y * 12 + mo); } loyal.push({ s, months: m.size, n: l.length, first: l[0], last: l[l.length - 1] }); }
      loyal.sort((a, b) => b.months - a.months || b.n - a.n);

      // played once, all the way through, never again
      const once = []; let onceAll = 0;
      for (const [s, l] of at) if (l.length === 1) { onceAll++; if (this.end[l[0]] === 0 && last - this.loc[l[0]] > 365 * DAY) once.push(l[0]); }

      const sessions = [...this.sessions()].sort((a, b) => b.ms - a.ms);
      return { obs: spread(obs, x => S[x.s].a), loops: spread(loops, x => x.s), back: spread(back, x => S[x.s].a), left, loyal, once, onceAll, longest: sessions.slice(0, 5), gap: this.gap() };
    });
  }

  search(q, limit = 8) {
    const f = fold(q); if (!f) return { artists: [], songs: [], albums: [] };
    if (!this._idx) this._idx = { a: this.artists.map(x => fold(x.n)), s: this.songs.map(x => fold(x.n)), al: this.albums.map(x => fold(x.n)) };
    const pick = (idx, list) => { const starts = [], has = []; for (let i = 0; i < idx.length && starts.length < limit; i++) { if (!list[i].c) continue; const p = idx[i].indexOf(f); if (p === 0) starts.push(i); else if (p > 0 && has.length < limit) has.push(i); } return starts.concat(has).slice(0, limit); };
    return { artists: pick(this._idx.a, this.artists), songs: pick(this._idx.s, this.songs), albums: pick(this._idx.al, this.albums) };
  }
}

export const fold = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '').trim();
// at most two entries in a row of results may share the same subject
function spread(list, key) { const seen = new Map(), out = []; for (const x of list) { const k = key(x), c = seen.get(k) || 0; if (c >= 1) continue; seen.set(k, c + 1); out.push(x); if (out.length >= 40) break; } return out; }

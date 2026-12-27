// Keeping an archive up to date: how old it is, whether a new file is on order, adding newer plays on the end, and what a new file brought.
import { REAL_MS, F_DIARY, F_TOPUP } from './engine.js';
import { rowsOfListens, sources } from './live.js';
import { Archive, DAY } from './archive.js';
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { pref } from './store.js';
import { today } from './daily.js';
export { rowsOfListens };

/* ---- how it stands ---- */
export const SPOTIFY = 'https://www.spotify.com/account/privacy/', LONGEST = 30, STALE = 45;
export const orderOf = () => { const d = pref.get('ordered', 0); return d && today() - d <= 60 ? { d, by: d + LONGEST, late: today() > d + LONGEST } : null; };
export const placeOrder = (d = today()) => pref.set('ordered', d), cancelOrder = () => pref.set('ordered', 0);
export const ageOf = A => Math.max(0, today() - A.day1);

/* ---- newer plays on the end of what is already there. rows: { loc, ms, t, a, al, id, who } ---- */
export function extend(raw, rows) {
  const last = raw.loc[raw.nReal - 1], S1 = raw.songs[raw.song[raw.nReal - 1]], end = S1.n.toLowerCase(), seen = new Set(), add = rows.filter(r => { if (!r.t || !r.a || !(r.loc > last + 45)) return false; if (r.loc < last + r.ms / 2000 && r.t.toLowerCase() === end) return false; const k = r.loc + '\u0000' + r.t.toLowerCase() + '\u0000' + r.a.toLowerCase(); return seen.has(k) ? false : !!seen.add(k); }).sort((x, y) => x.loc - y.loc), good = add.filter(r => r.ms >= REAL_MS), brief = add.filter(r => r.ms < REAL_MS); if (!good.length) return null;
  const songs = raw.songs.map(s => ({ ...s })), artists = raw.artists.map(a => ({ ...a })), albums = raw.albums.map(a => ({ ...a })), aKey = new Map(artists.map((a, i) => [a.n.toLowerCase().trim(), i])), sKey = new Map(songs.map((s, i) => [s.n.toLowerCase().trim() + '\u0000' + s.a, i])), alKey = new Map(albums.map((a, i) => [a.a + '\u0000' + a.n.toLowerCase(), i]));
  const byId = new Map(); songs.forEach((s, i) => { if (s.id && !byId.has(s.id)) byId.set(s.id, i); });
  const idOf = r => {
    const who = (r.who || [r.a]).map(w => w.toLowerCase().trim()), known = r.id ? byId.get(r.id) : undefined; if (known !== undefined && who.includes(artists[songs[known].a].n.toLowerCase().trim())) return known; for (const w of who) { const x = aKey.get(w), y = x === undefined ? undefined : sKey.get(r.t.toLowerCase().trim() + '\u0000' + x); if (y !== undefined) return y; }
    const ak = r.a.toLowerCase().trim(); let a = aKey.get(ak); if (a === undefined) { a = artists.push({ n: r.a.trim(), c: 0, ms: 0, sk: 0, f: 0, l: 0 }) - 1; aKey.set(ak, a); }
    const sk = r.t.toLowerCase().trim() + '\u0000' + a; let s = sKey.get(sk); if (s === undefined) { let al = -1; if (r.al) { const k = a + '\u0000' + r.al.toLowerCase(); al = alKey.get(k); if (al === undefined) { al = albums.push({ n: r.al, a, c: 0, s: -1, id: r.id || '' }) - 1; alKey.set(k, al); } } s = songs.push({ n: r.t.trim(), a, al, id: r.id || '', c: 0, ms: 0, sk: 0, fin: 0, f: 0, l: 0 }) - 1; sKey.set(sk, s); if (al >= 0 && albums[al].s < 0) albums[al].s = s; } return s;
  };
  for (const r of good) { const s = r.s = idOf(r), S = songs[s], X = artists[S.a]; S.c++; S.ms += r.ms; X.c++; X.ms += r.ms; if (!S.f) S.f = r.loc; S.l = r.loc; if (!X.f) X.f = r.loc; X.l = r.loc; if (S.al >= 0) albums[S.al].c++; }
  for (const r of brief) { const s = r.s = idOf(r); songs[s].sk++; artists[songs[s].a].sk++; }
  // the biggest first, as everywhere else
  const by = (x, y, i, j) => y.c - x.c || y.ms - x.ms || i - j, so = songs.map((_, i) => i).sort((i, j) => by(songs[i], songs[j], i, j)), ao = artists.map((_, i) => i).sort((i, j) => by(artists[i], artists[j], i, j)), sn = new Int32Array(songs.length), an = new Int32Array(artists.length); so.forEach((o, i) => { sn[o] = i; }); ao.forEach((o, i) => { an[o] = i; });
  const nReal = raw.nReal + good.length, n = raw.n + add.length, briefOld = raw.n - raw.nReal, out = { ...raw, n, nReal, songs: so.map(o => ({ ...songs[o], a: an[songs[o].a] })), artists: ao.map(o => artists[o]), albums: albums.map(a => ({ ...a, a: an[a.a], s: a.s >= 0 ? sn[a.s] : -1 })) };
  const put = (k, T, f) => { const o = out[k] = new T(n), src = raw[k], g = k === 'song' ? v => sn[v] : v => v; for (let i = 0; i < raw.nReal; i++) o[i] = g(src[i]); good.forEach((r, i) => { o[raw.nReal + i] = f(r); }); for (let i = 0; i < briefOld; i++) o[nReal + i] = g(src[raw.nReal + i]); brief.forEach((r, i) => { o[nReal + briefOld + i] = f(r); }); };
  put('loc', Int32Array, r => r.loc); put('ms', Uint32Array, r => r.ms); put('song', Uint32Array, r => sn[r.s]); put('country', Uint8Array, () => raw.home); put('device', Uint8Array, () => 9); put('start', Uint8Array, () => 6); put('end', Uint8Array, () => 5); put('flags', Uint8Array, r => r.d ? F_TOPUP | F_DIARY : F_TOPUP);
  out.stats = { ...raw.stats, rows: raw.stats.rows + add.length, brief: raw.stats.brief + brief.length, toppedUp: (raw.stats.toppedUp || 0) + add.length }; return out;
}
export const rowsOf = A => Array.from({ length: A.n }, (_, i) => { const s = A.songs[A.song[i]]; return { loc: A.loc[i], ms: A.ms[i], t: s.n, a: A.artists[s.a].n, al: s.al >= 0 ? A.albums[s.al].n : '', id: s.id, d: A.flags[i] & F_DIARY ? 1 : 0 }; });

/* ---- a new full file over what is already there. The file wins for every day it covers, and anything after it stays ---- */
export function renew(old, file) {
  const o = sources(old), f = sources(file); if (file.lite || (!old.lite && o.full > f.full)) return { A: old, older: true }; const raw = extend(rawOf(file), rowsOf(old)), A = raw ? new Archive(raw) : file; return { A, since: o.fileTo, to: f.fileTo, same: !old.lite && o.full === f.full, kept: A.nReal - file.nReal, swapped: Math.max(0, o.n - sources(A).n) };
}
/* ---- a one-year file on the end of a full one. It beats the diary too, so the diary steps aside and then carries on after it ---- */
export function addYear(old, file) {
  const o = sources(old), mine = rowsOf(old).filter(r => r.d), up = extend(mine.length ? without(rawOf(old), i => old.flags[i] & F_DIARY) : rawOf(old), rowsOf(file)); if (!up) return null;
  const A = new Archive(mine.length && extend(up, mine) || up); return { A, since: o.fileTo, to: Math.floor(up.loc[up.nReal - 1] / DAY), swapped: Math.max(0, o.n - sources(A).n) };
}
// the same shop with some plays taken off the shelves. The order is put right by whatever is added next
function without(raw, drop) {
  const songs = raw.songs.map(s => ({ ...s })), artists = raw.artists.map(a => ({ ...a })), albums = raw.albums.map(a => ({ ...a })), keep = [], S = new Set(), X = new Set(); let nReal = 0;
  for (let i = 0; i < raw.n; i++) { if (!drop(i)) { keep.push(i); if (i < raw.nReal) nReal++; continue; } const q = raw.song[i], s = songs[q], a = artists[s.a]; S.add(q); X.add(s.a); if (i < raw.nReal) { s.c--; s.ms -= raw.ms[i]; a.c--; a.ms -= raw.ms[i]; if (s.al >= 0) albums[s.al].c--; } else { s.sk--; a.sk--; } }
  S.forEach(q => { songs[q].f = songs[q].l = 0; }); X.forEach(q => { artists[q].f = artists[q].l = 0; }); for (let k = 0; k < nReal; k++) { const q = raw.song[keep[k]], a = songs[q].a, t = raw.loc[keep[k]]; if (S.has(q)) { songs[q].f ||= t; songs[q].l = t; } if (X.has(a)) { artists[a].f ||= t; artists[a].l = t; } }
  const gone = raw.n - keep.length, out = { ...raw, n: keep.length, nReal, songs, artists, albums, stats: { ...raw.stats, rows: raw.stats.rows - gone, brief: raw.stats.brief - (raw.n - raw.nReal - (keep.length - nReal)), toppedUp: Math.max(0, (raw.stats.toppedUp || 0) - gone) } }; for (const k of ['loc', 'ms', 'song', 'country', 'device', 'start', 'end', 'flags']) { const T = raw[k].constructor, o = new T(keep.length); keep.forEach((i, j) => { o[j] = raw[k][i]; }); out[k] = o; } return out;
}
export const rawOf = A => { const o = {}; for (const k of ['v', 'n', 'nReal', 'lite', 'loc', 'ms', 'song', 'country', 'device', 'start', 'end', 'flags', 'songs', 'artists', 'albums', 'countries', 'home', 'stats']) o[k] = A[k]; return o; };

/* ---- is this file from the same person? Half of the smaller top forty turning up in the other is plenty ---- */
export function samePerson(A, B) { const top = X => X.artists.filter(a => a.c).slice(0, 40).map(a => a.n.toLowerCase()), a = top(A), all = new Set(B.artists.map(x => x.n.toLowerCase())), b = top(B), all2 = new Set(A.artists.map(x => x.n.toLowerCase())); const k = (l, s) => l.filter(x => s.has(x)).length / Math.max(1, l.length); return Math.max(k(a, all), k(b, all2)) >= .5; }

/* ---- what a new file brought ---- */
export function delivery(A, B, since = A.day1, to = B.day1) {              // A before, B now, and the days the new file adds
  const from = B.dayFrom[Math.max(0, Math.min(B.nDays, since - B.day0 + 1))], end = B.dayFrom[Math.max(0, Math.min(B.nDays, to - B.day0 + 1))], n = end - from; if (n <= 0) return null; let ms = 0; const s = new Map(), a = new Map(), days = new Set(); for (let i = from; i < end; i++) { ms += B.ms[i]; const q = B.song[i], r = B.songs[q].a; s.set(q, (s.get(q) || 0) + 1); a.set(r, (a.get(r) || 0) + 1); days.add(B.dayAt(i)); }
  const line = B.loc[from], newSongs = [...s].filter(([q]) => B.songs[q].f >= line), newArtists = [...a].filter(([q]) => B.artists[q].f >= line), best = m => [...m].sort((x, y) => y[1] - x[1])[0], was = new Map(A.artists.map((x, i) => [x.n.toLowerCase(), i])), climbs = B.artists.slice(0, 50).map((x, i) => ({ i, was: was.has(x.n.toLowerCase()) ? was.get(x.n.toLowerCase()) : -1 })).filter(c => c.was > c.i && c.was - c.i >= 2).sort((x, y) => (y.was - y.i) / (y.i + 3) - (x.was - x.i) / (x.i + 3));
  return { n, ms, days: days.size, from: since + 1, to, song: best(s), artist: best(a), newSongs: newSongs.length, newArtists: newArtists.length, find: best(newArtists.length ? newArtists : [[-1, 0]]), climb: climbs[0] || null, top: A.songs[0].n.toLowerCase() !== B.songs[0].n.toLowerCase() ? 0 : -1 };
}

/* ---- a copy to carry to another device ---- */
const ARR = { loc: Int32Array, ms: Uint32Array, song: Uint32Array, country: Uint8Array, device: Uint8Array, start: Uint8Array, end: Uint8Array, flags: Uint8Array }, REST = ['v', 'n', 'nReal', 'lite', 'songs', 'artists', 'albums', 'countries', 'home', 'stats'];
export function pack(raw) { const f = { 'archive.json': strToU8(JSON.stringify(Object.fromEntries(REST.map(k => [k, raw[k]])))) }; for (const k in ARR) f[k] = new Uint8Array(raw[k].buffer, raw[k].byteOffset, raw[k].byteLength); return zipSync(f, { level: 6 }); }
export function unpack(buf) { const f = unzipSync(buf), o = JSON.parse(strFromU8(f['archive.json'])); if (o.v !== 3 || !(o.nReal > 0) || o.n < o.nReal) throw new Error('not ours'); for (const k in ARR) { const b = f[k]; if (!b || b.byteLength !== o.n * ARR[k].BYTES_PER_ELEMENT) throw new Error('damaged'); o[k] = new ARR[k](b.slice().buffer); } return o; }

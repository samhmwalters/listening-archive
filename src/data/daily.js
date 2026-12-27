// What changes every day without a new file: a parcel of your own, a parcel that is the same for everybody, a stamp card and a forgotten record.
// All of it is worked out from the date on this device. Nothing is fetched and nobody is told.
import { pref } from './store.js';
import { SHARED } from './shared.js';
import { fold, ymd, fmtDay, monthName, dayOf } from './archive.js';

export const TRIES = 6, STAMPS = 10;
export const NO1 = Date.UTC(2026, 11, 27) / 864e5;                       // the day of parcel number one
export const today = (d = new Date()) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
export const numberOf = d => Math.max(1, d - NO1 + 1);
export const untilNext = (d = new Date()) => Math.max(1, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d) / 60000));   // minutes
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const mix = (list, seed) => { const R = rng(seed), a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const keyOf = (t, a) => t + '\u0000' + a;
// two pressings of one song are the same answer
const bare = s => fold(s).replace(/\s*[([].*?[)\]]/g, '').replace(/\s+-\s+.*$/, '').replace(/[^\p{L}\p{N}]+/gu, '') || fold(s);
export const sameSong = (t1, a1, t2, a2) => fold(a1) === fold(a2) && bare(t1) === bare(t2);

/* ---- the parcel everybody gets: once round the whole list before anything comes up twice ---- */
let order; export const theirs = d => { order ||= mix(SHARED.map((_, i) => i), 1977); const n = SHARED.length, k = ((d - NO1) % n + n) % n; return order[k]; };

/* ---- your own: a song you have played a fair bit, not one from the last couple of months of parcels ---- */
export function mine(A, d, recent = []) {
  const S = A.songs, need = Math.max(3, Math.min(10, S[Math.min(S.length - 1, 60)].c)), pool = []; for (let i = 0; i < S.length && pool.length < 400 && S[i].c >= need; i++) pool.push(i); if (!pool.length) pool.push(0);
  const old = new Set(recent), fresh = pool.filter(i => !old.has(keyOf(S[i].n, A.artists[S[i].a].n))), from = fresh.length ? fresh : pool; return from[Math.floor(rng(hash(d + ':' + S[0].n + A.artists[0].n))() * from.length)];
}
export const findSong = (A, key) => { const [t, a] = key.split('\u0000'); return A.songs.findIndex(s => s.n === t && A.artists[s.a].n === a); };

/* ---- remembering how it went ---- */
const slot = (kind, ex) => 'parcel.' + (kind === 'mine' && ex ? 'ex.' : '') + kind;
export function load(kind, ex, d, pick) {                                  // { d, k: answer, g: guesses, done: 0 not yet, 1 got it, 2 beaten }
  const s = pref.get(slot(kind, ex), null); if (s && s.d === d) return s; const old = s || {}, k = pick(old.old || []); return { d, k, g: [], done: 0, old: old.k ? [old.k, ...(old.old || [])].slice(0, 60) : old.old || [] };
}
export const opened = (kind, ex, d) => { const s = pref.get(slot(kind, ex), null); return !!(s && s.d === d && s.done); };
export function save(kind, ex, s) { pref.set(slot(kind, ex), s); }
export function tallyUp(kind, ex, s) { const k = 'parcels.' + (kind === 'mine' && ex ? 'ex.' : '') + kind, t = pref.get(k, { n: 0, won: 0, in: [0, 0, 0, 0, 0, 0] }); t.n++; if (s.done === 1) { t.won++; t.in[s.g.length - 1]++; } pref.set(k, t); return t; }
export const tallyOf = (kind, ex) => pref.get('parcels.' + (kind === 'mine' && ex ? 'ex.' : '') + kind, { n: 0, won: 0, in: [0, 0, 0, 0, 0, 0] });

/* ---- the stamp card: one a day for opening a parcel. A missed day costs nothing ---- */
export const cardOf = () => pref.get('card', { s: [], full: 0 });
export function stamp(d) { const c = cardOf(); if (c.s.length >= STAMPS && c.s[c.s.length - 1] !== d) { c.s = []; } if (c.s[c.s.length - 1] === d) return { card: c, fresh: false }; c.s.push(d); if (c.s.length === STAMPS) c.full++; pref.set('card', c); return { card: c, fresh: true }; }

/* ---- something you loved and put down ---- */
export function forgotten(A, d, skip = 0) {
  const last = A.loc[A.nReal - 1], S = A.songs, top = Math.max(6, Math.min(15, S[Math.min(S.length - 1, 200)].c)), at = days => S.map((s, i) => i).filter(i => S[i].c >= top && last - S[i].l > days * 86400);
  let L = at(365); if (L.length < 12) L = at(180); if (L.length < 6) L = at(60); return L.length ? mix(L.slice(0, 260), 4242)[(d * 1 + skip * 97) % Math.min(260, L.length)] : -1;
}
const plainMonth = day => { const [y, m] = ymd(day); return monthName(m) + ' ' + y; };

/* ---- clues ---- */
export const blanks = (t, show = 0) => t.replace(/\p{L}|\p{N}/gu, (c, i) => { const start = i === 0 || !/[\p{L}\p{N}'’]/u.test(t[i - 1]); return show && start ? c.toUpperCase() : '_'; });
const words = t => t.trim().split(/\s+/).length, W = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const part = h => h < 5 ? 'in the small hours' : h < 9 ? 'first thing in the morning' : h < 12 ? 'in the morning' : h < 17 ? 'in the afternoon' : h < 21 ? 'in the evening' : 'late at night', DAYS = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'];
export function myClues(A, i) {
  const s = A.songs[i], a = A.artists[s.a].n, P = A.playsOf('song', i), bits = new Map(), wd = new Array(7).fill(0), mo = new Map(); for (const p of P) { const q = part(Math.floor(A.loc[p] % 86400 / 3600)), day = A.dayAt(p); bits.set(q, (bits.get(q) || 0) + 1); wd[((day + 3) % 7 + 7) % 7]++; const [y, m] = ymd(day), k = y * 12 + m; mo.set(k, (mo.get(k) || 0) + 1); }
  const when = [...bits].sort((x, y) => y[1] - x[1])[0][0], best = [...mo].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0];
  return [`You mostly play it ${when}, and most of all on ${DAYS[wd.indexOf(Math.max(...wd))]}.`, `Your biggest month for it was ${monthName(best[0] % 12)} ${Math.floor(best[0] / 12)}, with ${best[1]} ${best[1] === 1 ? 'play' : 'plays'}.`, { l: `The title is ${words(s.n) <= 10 ? W[words(s.n)] : words(s.n)} ${words(s.n) === 1 ? 'word' : 'words'} long.`, b: blanks(s.n) }, { l: 'The artist:', b: blanks(a, 1), ear: true }, { l: 'The first letters:', b: blanks(s.n, 1) }];
}
export function theirClues(x) { return [{ l: `The title is ${W[words(x.t)] || words(x.t)} ${words(x.t) === 1 ? 'word' : 'words'} long.`, b: blanks(x.t) }, `It is filed under ${x.kind}.`, { l: 'The artist:', b: blanks(x.a, 1) }, { l: 'You can hold it up to your ear now.', ear: true }, { l: 'The first letters:', b: blanks(x.t, 1) }]; }

/* ---- how close a guess was. s: yes, no, up (the answer is higher or later), down ---- */
const dir = (g, a) => g === a ? 'yes' : a > g ? 'up' : 'down';
export function myMarks(A, g, i) { const G = A.songs[g], X = A.songs[i], m = l => { const [y, q] = ymd(Math.floor(l / 86400)); return y * 12 + q; }, sh = l => fmtDay(Math.floor(l / 86400), { short: true }).replace(/^\d+ /, ''); return [{ l: 'Artist', v: A.artists[G.a].n, s: G.a === X.a ? 'yes' : 'no' }, { l: 'Plays', v: String(G.c), s: dir(G.c, X.c), t: ['more', 'fewer'] }, { l: 'First played', v: sh(G.f), s: dir(m(G.f), m(X.f)), t: ['later', 'earlier'] }, { l: 'Last played', v: sh(G.l), s: dir(m(G.l), m(X.l)), t: ['later', 'earlier'] }]; }
export function theirMarks(g, x) { return [{ l: 'Artist', v: g.a, s: g.a === x.a ? 'yes' : 'no' }, { l: 'Year', v: String(g.y), s: dir(g.y, x.y), t: ['later', 'earlier'], near: Math.abs(g.y - x.y) <= 3 }, { l: 'Section', v: g.kind, s: g.kind === x.kind ? 'yes' : 'no' }, { l: 'From', v: g.from, s: g.from === x.from ? 'yes' : 'no' }]; }
// the picture you paste to a friend: brown paper for a miss, yellow for the right artist, green for got it
export const squares = (s, right) => s.g.map((g, i) => s.done === 1 && i === s.g.length - 1 ? '🟩' : right(g) ? '🟨' : '🟫').join('');

// Things you can send in a link. Everything is packed into the link itself: nothing is stored online.
import { deflateSync, inflateSync, strToU8, strFromU8 } from 'fflate';
import { fold } from './archive.js';
import { SITE } from '../games/shared.js';
const enc = o => btoa(String.fromCharCode(...deflateSync(strToU8(JSON.stringify(o)), { level: 9 }))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), dec = s => { if (!s || s.length > 9000) return null; try { return JSON.parse(strFromU8(inflateSync(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))); } catch { return null; } };
const t = (v, n = 120) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n), k = v => Math.max(0, Math.min(1e7, Math.floor(+v) || 0));
export const base = () => /^https?:/.test(location.protocol) && !/^(\[?::1|127\.|(.+\.)?localhost)/.test(location.hostname) ? location.origin + location.pathname : SITE;
export const here = () => location.origin + location.pathname;

/* ---- a shop window: top twenty artists, ten songs ---- */
export function windowOf(A, name, kind) {
  const R = A.artists.filter(a => a.c).slice(0, 20), out = []; const per = new Map(); for (const s of A.songs) { if (!s.c || out.length === 10) break; const n = per.get(s.a) || 0; if (n > 1) continue; per.set(s.a, n + 1); const i = R.indexOf(A.artists[s.a]); out.push([s.n.slice(0, 80), i >= 0 ? i : A.artists[s.a].n.slice(0, 60), s.c]); }
  return { n: t(name, 40), y: A.y0, p: A.nReal, h: Math.round(A.totalMs / 36e5), k: kind || '', a: R.map(a => [a.n.slice(0, 60), a.c]), s: out };
}
export function readWindow(s) { const o = dec(s); if (!o || !Array.isArray(o.a) || !Array.isArray(o.s) || !o.a.length || !o.s.length) return null; const a = o.a.slice(0, 40).map(x => [t(x && x[0], 80), k(x && x[1])]).filter(x => x[0]), S = o.s.slice(0, 20).map(x => [t(x && x[0]), typeof (x && x[1]) === 'number' ? (a[x[1]] || [''])[0] : t(x && x[1], 80), k(x && x[2])]).filter(x => x[0] && x[1]); return a.length && S.length ? { n: t(o.n, 40), y: k(o.y), p: k(o.p), h: k(o.h), k: t(o.k, 40), a, s: S } : null; }
export const windowLink = (w, at = base()) => at + '#w=' + enc(w);

/* ---- a mixtape: up to twelve songs and a note ---- */
export const TAPES = ['cream', 'red', 'ink', 'mustard', 'teal'], TAPE_MAX = 12;
export const tapeOf = o => ({ n: t(o.name, 40), t: t(o.title, 40), w: t(o.note, 240), c: Math.max(0, TAPES.indexOf(o.colour)), s: o.songs.slice(0, TAPE_MAX).map(([a, b]) => [t(a, 90), t(b, 70)]) });
export function readTape(s) { const o = dec(s); if (!o || !Array.isArray(o.s)) return null; const S = o.s.slice(0, TAPE_MAX).map(x => [t(x && x[0], 90), t(x && x[1], 70)]).filter(x => x[0] && x[1]); return S.length ? { n: t(o.n, 40), t: t(o.t, 40) || 'A tape for you', w: t(o.w, 240), c: TAPES[k(o.c) % TAPES.length], s: S } : null; }
export const tapeLink = (x, at = base()) => at + '#m=' + enc(x);

/* ---- two listeners side by side. Plain counts, no made-up score ---- */
export function compare(A, w) {
  const at = new Map(A.artists.map((x, i) => [fold(x.n), i])), sg = new Map(A.songs.map((x, i) => [fold(x.n) + '\u0000' + fold(A.artists[x.a].n), i])), rows = w.a.map(([n, c]) => { const i = at.get(fold(n)); return { n, them: c, you: i === undefined ? 0 : A.artists[i].c, i: i ?? -1 }; }), both = rows.filter(r => r.you >= 10), yours = A.artists.filter(a => a.c).slice(0, 20).map(a => fold(a.n)), top = rows.filter(r => yours.includes(fold(r.n)));
  const songs = w.s.map(([n, a, c]) => { const i = sg.get(fold(n) + '\u0000' + fold(a)); return { n, a, them: c, you: i === undefined ? 0 : A.songs[i].c, i: i ?? -1 }; });
  return { rows, both, top, songs, never: rows.filter(r => r.you === 0), fav: [...both].sort((x, y) => Math.min(y.them / w.p, y.you / A.nReal) - Math.min(x.them / w.p, x.you / A.nReal))[0] || null };
}

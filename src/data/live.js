// What a ListenBrainz diary says, turned into something that can be laid next to a Spotify file.
import { fold, ymd, DAY } from './archive.js';
import { F_DIARY, F_TOPUP } from './engine.js';
import { makeOffsets } from './zones.js';

// one diary entry. ListenBrainz copies Spotify's own note of a play, which is written when the song ends; other apps write theirs when it begins
export function trackOf(l) {
  const m = l.track_metadata || {}, x = m.additional_info || {}, list = v => (Array.isArray(v) ? v : []).filter(s => typeof s === 'string' && s), client = String(x.submission_client || '').toLowerCase(), own = list(x.release_artist_names), all = list(x.artist_names), by = String(m.artist_name || all.join(', ')), id = String(x.spotify_id || x.origin_url || '').match(/track\/([A-Za-z0-9]{10,})/);
  // a file from Spotify names one artist a song, the one the album is under. A compilation is under nobody, so it takes the first on the song
  const main = own[0] && !/^various artists$/i.test(own[0]) ? own[0] : all[0] || by;
  return { t: String(m.track_name || ''), a: main, by, who: [...new Set([main, ...own, ...all, by])], al: String(m.release_name || ''), id: id ? id[1] : '', dur: +x.duration_ms || (+x.duration || 0) * 1000 || 0, ms: +x.ms_played || 0, at: +l.listened_at || 0, ended: (client === 'listenbrainz' && x.music_service === 'spotify.com') || client.startsWith('spotify extended') };
}

// diary entries as plays: when each one began, how long it can have lasted, and nothing written down twice
export function playsOf(tracks) {
  const L = tracks.filter(k => k.t && k.a && k.at > 0).sort((x, y) => x.at - y.at), out = [], same = (x, y) => x.t === y.t && x.a === y.a;
  L.forEach((k, i) => {
    const dur = Math.min(k.dur || 200000, 36e5), p = out[out.length - 1]; let ms = k.ms || dur;
    // the same song again before half of it could have played is one listen written down twice
    if (p && same(p, k) && k.at - p.at < dur / 2000) return;
    // it cannot have lasted longer than the time since the last song ended, or until the next one began
    const room = k.ended ? p && p.ended ? k.at - p.at : 0 : L[i + 1] && !L[i + 1].ended && !same(L[i + 1], k) ? L[i + 1].at - k.at : 0; if (!k.ms && room >= 30) ms = Math.min(ms, room * 1000);
    out.push({ ...k, ms, from: k.ended ? k.at - Math.round(ms / 1000) : k.at });
  });
  return out;
}
// the same, on the clock on the wall, ready to go on the end of an archive
export function rowsOfListens(list, zone) { const off = makeOffsets(); return playsOf(list.map(trackOf)).map(k => ({ loc: k.from + off(zone, k.from), ms: k.ms, t: k.t, a: k.a, al: k.al, id: k.id, who: k.who, d: 1 })).sort((x, y) => x.loc - y.loc); }

// find a diary track among the songs of an archive: by Spotify's own number first, then by name and anyone credited on it
// “Dreams - 2004 Remaster” and “Dreams (Live)” are both “dreams”
const bare = t => fold(t.replace(/\s+[-–]\s+.*$/, '').replace(/\s*[([][^)\]]*[)\]]/g, '')) || fold(t);
export function finder(A) {
  return A.memo('finder', () => {
    const id = new Map(), nm = new Map(), ar = new Map(), ver = new Map(); A.artists.forEach((a, i) => { const k = fold(a.n); if (!ar.has(k)) ar.set(k, i); }); A.songs.forEach((s, i) => { if (s.id && !id.has(s.id)) id.set(s.id, i); const k = fold(s.n) + '\u0000' + s.a; if (!nm.has(k)) nm.set(k, i); if (s.c) { const b = bare(s.n) + '\u0000' + s.a, o = ver.get(b); if (o === undefined || A.songs[o].c < s.c) ver.set(b, i); } });
    return { song(k) { if (k.id && id.has(k.id)) return id.get(k.id); for (const w of k.who || [k.a]) { const a = ar.get(fold(w)), s = a === undefined ? undefined : nm.get(fold(k.t) + '\u0000' + a); if (s !== undefined) return s; } return -1; }, artist(k) { for (const w of k.who || [k.a]) { const a = ar.get(fold(w)); if (a !== undefined && A.artists[a].c) return a; } return -1; },
      // the version of it they play most, for a song that is not here under its own name
      near(k) { for (const w of k.who || [k.a]) { const a = ar.get(fold(w)), s = a === undefined ? undefined : ver.get(bare(k.t) + '\u0000' + a); if (s !== undefined) return s; } return -1; } };
  });
}

// which part of an archive came in a file and which part came from the diary. full: the last play in an Extended file, which knows more than a one-year one
export function sources(A) {
  return A.memo('sources', () => {
    let last = -1, full = 0, first = -1, n = 0, ms = 0; for (let i = 0; i < A.nReal; i++) { const f = A.flags[i]; if (f & F_DIARY) { n++; ms += A.ms[i]; if (first < 0) first = i; continue; } last = i; if (!(f & F_TOPUP)) full = A.loc[i]; }
    const d = i => Math.floor(A.loc[i] / DAY), fileTo = last < 0 ? A.day0 : d(last); return { fileTo, full, n, ms, from: first < 0 ? 0 : d(first), gap: first < 0 ? 0 : Math.max(0, d(first) - fileTo - 1), files: A.nReal - n };
  });
}

// how many times each of these had been played before, counting the archive and the ones ahead of it in the list. plays: oldest first. now(k) is the same for a song that is on at this moment
export function priors(A, plays) {
  const F = finder(A), off = makeOffsets(), end = A.loc[A.nReal - 1], pend = new Map(), out = new Map(), id = (s, k) => s >= 0 ? s : fold(k.t) + '\u0000' + fold(k.a);
  for (const k of plays) { const s = F.song(k), q = id(s, k), loc = k.from + off(A.stats.zone, k.from), new_ = loc > end + 45; out.set(k, (s < 0 ? 0 : new_ ? A.songs[s].c : A.playsOf('song', s).filter(i => A.loc[i] < loc - 45).length) + (pend.get(q) || 0)); if (new_) pend.set(q, (pend.get(q) || 0) + 1); }
  return { of: k => out.get(k) || 0, now(k) { const s = F.song(k); return (s >= 0 ? A.songs[s].c : 0) + (pend.get(id(s, k)) || 0); }, waiting: [...pend.values()].reduce((x, v) => x + v, 0) };
}

// what the file knows about a song. more: how many plays to add to, or take from, what the archive holds
export function knows(A, k, more = 0) {
  const F = finder(A), s = F.song(k), a = s >= 0 ? A.songs[s].a : F.artist(k), S = s >= 0 ? A.songs[s] : null, c = (S ? S.c : 0) + more, X = a >= 0 ? A.artists[a] : null, o = { s, a, c, no: c + 1, artist: X ? X.n : '', ac: X ? Math.max(0, X.c + Math.min(0, more)) : 0 };
  if (!c) { const v = F.near(k); if (v >= 0 && v !== s) o.near = { s: v, n: A.songs[v].n, c: A.songs[v].c }; }
  if (S && S.c) {
    const P = A.playsOf('song', s), by = new Map(); for (const i of P) { const y = ymd(A.dayAt(i))[0]; by.set(y, (by.get(y) || 0) + 1); } o.first = Math.floor(S.f / DAY); o.last = Math.floor(S.l / DAY); o.years = [...by].sort((x, y) => x[0] - y[0]); o.best = [...by].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0];
    // where it stands, and where one more play would put it
    const rank = v => { let lo = 0, hi = A.songs.length; while (lo < hi) { const m = lo + hi >> 1; if (A.songs[m].c > v) lo = m + 1; else hi = m; } return lo + 1; }; o.rank = rank(S.c); o.now = rank(o.no); o.next = o.rank > 1 ? { s: o.rank - 2, by: A.songs[o.rank - 2].c - c } : null;
  }
  return o;
}

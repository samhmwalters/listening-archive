// What somebody is playing right now, from their public ListenBrainz diary. Asks only while a page that shows it is open and in front.
import { trackOf } from '../data/live.js';
const API = 'https://api.listenbrainz.org/1/user/';
// join: their plain /login/ page says “Page not found” to anyone already signed in, so this goes straight to the form for a new account
export const LB = { join: 'https://listenbrainz.org/login/musicbrainz/?login_hint=register&next=https%3A%2F%2Flistenbrainz.org%2F', profile: 'https://metabrainz.org/profile', connect: 'https://listenbrainz.org/settings/music-services/details/', home: 'https://listenbrainz.org/' };
export const cleanName = s => { s = String(s || '').trim(); const m = s.match(/listenbrainz\.org\/user\/([^/?#]+)/i); try { s = m ? decodeURIComponent(m[1]) : s; } catch { /* left as typed */ } return s.replace(/^@/, '').slice(0, 64); };
const keyOf = k => k ? k.id || k.t + '\u0000' + k.by : '';

export class Live {
  // state: finding, live (something is on), quiet (nothing is), down (no answer), nobody (no such name)
  constructor(user) { this.user = user; this.state = 'finding'; this.now = null; this.recent = []; this.subs = new Set(); this.wait = 15000; this.at = 0; this.wake = () => { if (!document.hidden && this.users) { clearTimeout(this.t); this.beat(); } }; this.users = 0; }
  on(f) { this.subs.add(f); if (!this.users++) { document.addEventListener('visibilitychange', this.wake); this.beat(); } return () => { if (!this.subs.delete(f)) return; if (!--this.users) { clearTimeout(this.t); document.removeEventListener('visibilitychange', this.wake); } }; }
  emit() { this.subs.forEach(f => f(this)); }
  async ask(path) { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(API + encodeURIComponent(this.user) + path, { credentials: 'omit', signal: c.signal }); if (r.status === 404) throw new Error('NOBODY'); if (!r.ok) throw new Error('DOWN'); return (await r.json()).payload || {}; } finally { clearTimeout(t); } }
  async beat() {
    if (this.busy || document.hidden) return; this.busy = true;
    try {
      const p = await this.ask('/playing-now'), l = (p.listens || [])[0], k = l ? trackOf(l) : null, fresh = keyOf(k) !== keyOf(this.now); if (fresh && k) k.seen = Date.now(); if (fresh) this.now = k;
      // the list of what has finished is longer, so it is only asked for when the song changes, and once a minute
      if (fresh || Date.now() - this.at > 60000) { this.at = Date.now(); await this.more(); } this.state = this.now ? 'live' : 'quiet'; this.wait = this.now ? 15000 : 25000; this.ok = Date.now();
    } catch (e) { if (e.message === 'NOBODY') { this.state = 'nobody'; this.busy = false; this.emit(); return; } this.state = this.ok && Date.now() - this.ok < 120000 ? this.state : 'down'; this.wait = Math.min(300000, Math.max(20000, this.wait * 2)); }
    this.busy = false; if (this.users) { this.emit(); clearTimeout(this.t); this.t = setTimeout(() => this.beat(), this.wait); }
  }
  async more() {
    const have = this.recent, top = have.length ? have[0].at : 0, midnight = new Date().setHours(0, 0, 0, 0) / 1000; let L = (await this.ask('/listens?count=100' + (top ? '&min_ts=' + (top - 1) : ''))).listens || [];
    // a long day needs a second helping
    for (let n = 0; !top && n < 3 && L.length && L.length % 100 === 0 && L[L.length - 1].listened_at > midnight; n++) { const m = (await this.ask('/listens?count=100&max_ts=' + L[L.length - 1].listened_at)).listens || []; if (!m.length) break; L = L.concat(m); }
    const seen = new Set(), all = [...L.map(trackOf), ...have].filter(k => { const q = k.at + keyOf(k); return k.t && k.at && !seen.has(q) && seen.add(q); }).sort((a, b) => b.at - a.at); this.recent = all.slice(0, 500);
  }
}
let one; export const liveFor = user => one && one.user === user && one.state !== 'nobody' ? one : one = new Live(user);
// is there anybody by that name? Throws NOBODY or DOWN
export async function check(user) { const r = await fetch(API + encodeURIComponent(user) + '/listen-count', { credentials: 'omit' }); if (r.status === 404) throw new Error('NOBODY'); if (!r.ok) throw new Error('DOWN'); return ((await r.json()).payload || {}).count || 0; }

// the example listener is invented, so its record player pretends
export class Pretend {
  constructor(A) { this.A = A; this.user = ''; this.pretend = true; this.state = 'live'; this.subs = new Set(); this.n = 0; const now = Date.now(); let t = now / 1000 - 260; this.recent = []; for (let i = 0; i < 14; i++) { const k = this.pick(i + 1); k.at = Math.round(t); k.ended = true; t -= k.dur / 1000 + 8; this.recent.push(k); } this.now = { ...this.pick(0), seen: now - 40000 }; }
  pick(i) { const A = this.A, day = Math.floor(Date.now() / 864e5), at = Math.abs(Math.imul(day * 131 + i * 7919 + 17, 2654435761)) % A.nReal, s = A.songs[A.song[at]], a = A.artists[s.a].n; return { t: s.n, a, by: a, who: [a], al: s.al >= 0 ? A.albums[s.al].n : '', id: s.id, dur: Math.max(120000, A.ms[at]), ms: 0, at: 0 }; }
  on(f) { this.subs.add(f); if (this.subs.size === 1) this.t = setInterval(() => { if (document.hidden) return; const was = this.now; was.at = Math.round(Date.now() / 1000); was.ended = true; this.recent.unshift(was); this.now = { ...this.pick(--this.n), seen: Date.now() }; this.subs.forEach(g => g(this)); }, 40000); setTimeout(() => f(this)); return () => { this.subs.delete(f); if (!this.subs.size) clearInterval(this.t); }; }
}

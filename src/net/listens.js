// The optional daily top-up. ListenBrainz is a free, non-profit listening diary that can watch a Spotify account.
// Only ever asked if someone has typed in a user name, and only for plays newer than the archive.
const API = 'https://api.listenbrainz.org/1/user/';
export async function listensSince(user, since, { max = 30, onpage } = {}) {
  const out = []; let to = 0;
  for (let p = 0; p < max; p++) {
    const r = await fetch(API + encodeURIComponent(user) + '/listens?count=1000' + (to ? '&max_ts=' + to : ''), { credentials: 'omit' }); if (r.status === 404) throw new Error('NOBODY'); if (r.status === 429) { await new Promise(f => setTimeout(f, 1000 * Math.min(15, +(r.headers.get('X-RateLimit-Reset-In') || 5)))); p--; max--; continue; } if (!r.ok) throw new Error('DOWN');
    const L = ((await r.json()).payload || {}).listens || []; if (!L.length) break; for (const l of L) if (l.listened_at > since) out.push(l); onpage && onpage(out.length); const low = L[L.length - 1].listened_at; if (low <= since || low === to) break; to = low;
  }
  return out;
}

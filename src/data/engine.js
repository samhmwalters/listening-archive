// Turns rows from a Spotify export into one tidy archive. No DOM, no network: runs in a worker and under node.
import { zoneOf, makeOffsets } from './zones.js';

export const REAL_MS = 30000;               // Spotify's own line for "a play"
export const ENDS = ['finished', 'skipped', 'stopped', 'went back', 'app closed', 'other'];
export const STARTS = ['previous song ended', 'pressed next', 'picked it', 'pressed play', 'went back', 'other device', 'other'];
export const DEVICES = ['iPhone or iPad', 'Mac', 'Android', 'Windows', 'Speaker or cast', 'PlayStation', 'Xbox', 'TV', 'Web player', 'Other'];
export const F_SHUFFLE = 1, F_OFFLINE = 2, F_PRIVATE = 4, F_VIDEO = 8, F_TOPUP = 16, F_DIARY = 32;   // added from a one-year file, and added from ListenBrainz (which has both)

const NOISE = /\b(white|brown|pink|green|grey|gray) ?noise\b|focus waves|(rain|ocean|thunderstorm|nature|fan|shower|womb|sleep|relaxing) (sounds?|noises?|waves)\b|sounds? for (sleep|sleeping|relaxation)|binaural beats?|delta waves|brownian/i;

export class ExportError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

function endCode(r) {
  switch (r) {
    case 'trackdone': return 0;
    case 'fwdbtn': case 'clickrow': return 1;
    case 'endplay': case 'remote': return 2;
    case 'backbtn': return 3;
    case 'logout': case 'unexpected-exit': case 'unexpected-exit-while-paused': return 4;
    default: return 5;
  }
}
function startCode(r) {
  switch (r) {
    case 'trackdone': return 0;
    case 'fwdbtn': return 1;
    case 'clickrow': return 2;
    case 'playbtn': return 3;
    case 'backbtn': return 4;
    case 'remote': return 5;
    default: return 6;
  }
}
function deviceCode(p) {
  if (!p) return 9;
  p = p.toLowerCase();
  if (/playstation|ps[345]/.test(p)) return 5;
  if (p.includes('xbox')) return 6;
  if (/tizen|webos|tv|roku|comcast|chromecast.*tv|fire/.test(p) && !/ios|android os/.test(p)) return 7;
  if (/cast|partner|sonos|google|amazon|alexa|bose|speaker/.test(p) && !/^(ios|android|os x|osx|windows)/.test(p)) return 4;
  if (/^ios|iphone|ipad/.test(p)) return 0;
  if (/^os ?x|^osx|macos|^darwin/.test(p)) return 1;
  if (p.startsWith('android')) return 2;
  if (p.startsWith('windows')) return 3;
  if (p.includes('web_player') || p.includes('webplayer')) return 8;
  return 9;
}

class Intern {
  constructor() { this.map = new Map(); this.list = []; }
  id(key, make) {
    let i = this.map.get(key);
    if (i === undefined) { i = this.list.length; this.map.set(key, i); this.list.push(make ? make() : key); }
    return i;
  }
}

export class Builder {
  constructor() {
    this.rows = [];                          // [utcEnd, ms, song, country, device, start, end, flags]
    this.songs = new Intern(); this.artists = new Intern(); this.albums = new Intern(); this.countries = new Intern();
    this.total = 0; this.podcasts = { n: 0, ms: 0, shows: new Map() }; this.videos = 0; this.blank = 0;
    this.account = []; this.extended = 0;
    this.countries.id('??');
  }

  song(track, artist, album, uri) {
    const ak = artist.toLowerCase().trim();
    const a = this.artists.id(ak, () => ({ n: artist.trim() }));
    const key = track.toLowerCase().trim() + '\u0000' + a;
    const s = this.songs.id(key, () => ({ n: track.trim(), a, al: -1, id: '', votes: new Map() }));
    if (uri || album) {
      const v = this.songs.list[s].votes, k = (uri || '') + '\u0000' + (album || '');
      v.set(k, (v.get(k) || 0) + 1);
    }
    return s;
  }

  // One row of "Extended streaming history"
  extendedRow(r, video) {
    this.total++; this.extended++;
    if (video) this.videos++;
    const ms = r.ms_played | 0;
    if (r.episode_name || r.episode_show_name || r.audiobook_title) {
      if (ms >= REAL_MS) {
        const show = r.episode_show_name || r.audiobook_title || 'Unknown';
        this.podcasts.n++; this.podcasts.ms += ms; this.podcasts.shows.set(show, (this.podcasts.shows.get(show) || 0) + ms);
      }
      return;
    }
    const track = r.master_metadata_track_name, artist = r.master_metadata_album_artist_name;
    if (!track || !artist) { this.blank++; return; }
    const t = Date.parse(r.ts) / 1000;
    if (!(t > 0)) { this.blank++; return; }
    const uri = r.spotify_track_uri ? r.spotify_track_uri.slice(r.spotify_track_uri.lastIndexOf(':') + 1) : '';
    const flags = (r.shuffle ? F_SHUFFLE : 0) | (r.offline ? F_OFFLINE : 0) | (r.incognito_mode ? F_PRIVATE : 0) | (video ? F_VIDEO : 0);
    const cc = /^[A-Z]{2}$/.test(r.conn_country || '') && r.conn_country !== 'ZZ' ? r.conn_country : '??';
    this.rows.push([t, ms, this.song(track, artist, r.master_metadata_album_album_name || '', uri), this.countries.id(cc), deviceCode(r.platform), startCode(r.reason_start), endCode(r.reason_end), flags]);
  }

  // One row of the one-year "Account data" export: no country, device or reason, and only accurate to the minute
  accountRow(r) {
    if (!r.trackName || !r.artistName || !r.endTime) return;
    this.account.push(r);
  }

  build() {
    let lastExtended = 0, toppedUp = 0;
    for (const r of this.rows) if (r[0] > lastExtended) lastExtended = r[0];
    const lite = this.rows.length === 0;
    for (const r of this.account) {
      const t = Date.parse(r.endTime.replace(' ', 'T') + ':00Z') / 1000;
      if (!(t > 0)) continue;
      if (lite) this.total++;
      else if (t <= lastExtended + 60) continue;
      else { toppedUp++; this.total++; }
      this.rows.push([t, r.msPlayed | 0, this.song(r.trackName, r.artistName, '', ''), 0, 9, 6, 5, F_TOPUP]);
    }
    const rows = this.rows;
    if (!rows.length) throw new ExportError('EMPTY', 'There are no songs in this export.');
    rows.sort((x, y) => x[0] - y[0]);

    // the same play written twice
    let dupes = 0; const kept = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]; let dup = false;
      for (let j = kept.length - 1; j >= 0 && kept[j][0] === r[0]; j--) if (kept[j][2] === r[2] && kept[j][1] === r[1]) { dup = true; break; }
      if (dup) dupes++; else kept.push(r);
    }

    // sleep and focus noise: not music, and it can swamp a year
    const songs = this.songs.list, artists = this.artists.list;
    const artistRows = new Uint32Array(artists.length), artistNoise = new Uint32Array(artists.length);
    const looksNoise = songs.map(s => NOISE.test(s.n) || NOISE.test(artists[s.a].n));
    for (const r of kept) { const s = songs[r[2]]; artistRows[s.a]++; if (looksNoise[r[2]]) artistNoise[s.a]++; }
    // one oddly named song is not noise: it has to be most of what the artist does, and there has to be plenty of it
    const noiseSong = songs.map((s, i) => looksNoise[i] && artistNoise[s.a] >= 25 && artistNoise[s.a] >= artistRows[s.a] * 0.5);
    const noise = { rows: 0, ms: 0, names: new Map() };

    // home, and a clock for every play
    const counts = new Uint32Array(this.countries.list.length);
    for (const r of kept) counts[r[3]]++;
    let home = 0, best = 0;
    for (let c = 1; c < counts.length; c++) if (counts[c] > best) { best = counts[c]; home = c; }
    const zones = this.countries.list.map(c => zoneOf(c));
    const homeZone = zones[home] || (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC');
    const offset = makeOffsets();
    // A "trip" shorter than six hours between plays at home is a VPN or a roaming server, not a flight.
    const zoneAt = new Array(kept.length), real = new Uint8Array(kept.length);
    for (let i = 0; i < kept.length;) {
      let j = i; const c = kept[i][3];
      while (j < kept.length && kept[j][3] === c) j++;
      const blip = c !== home && i > 0 && j < kept.length && kept[j][0] - kept[i - 1][0] < 6 * 3600;
      const z = c === home || c === 0 || blip ? homeZone : zones[c] || homeZone;
      for (let k = i; k < j; k++) { zoneAt[k] = z; if (blip) real[k] = 2; }
      i = j;
    }

    const good = [], brief = []; let blips = 0;
    kept.forEach((r, i) => {
      if (noiseSong[r[2]]) {
        noise.rows++; noise.ms += r[1];
        const nm = artists[songs[r[2]].a].n; noise.names.set(nm, (noise.names.get(nm) || 0) + r[1]);
        return;
      }
      const startUtc = r[0] - Math.round(r[1] / 1000);
      const loc = startUtc + offset(zoneAt[i], startUtc);
      if (real[i] === 2) blips++;
      const row = { loc, ms: r[1], s: r[2], c: real[i] === 2 ? home : r[3] || home, d: r[4], st: r[5], en: r[6], f: r[7] };
      (r[1] >= REAL_MS ? good : brief).push(row);
    });
    if (!good.length) throw new ExportError('EMPTY', 'Every row in this export is under 30 seconds long, so there is nothing to show yet.');
    good.sort((a, b) => a.loc - b.loc); brief.sort((a, b) => a.loc - b.loc);

    // renumber songs, artists, albums by plays so that index 0 is the biggest
    const cnt = new Uint32Array(songs.length), msum = new Float64Array(songs.length), fin = new Uint32Array(songs.length), sk = new Uint32Array(songs.length);
    for (const p of good) { cnt[p.s]++; msum[p.s] += p.ms; if (p.en === 0) fin[p.s]++; }
    for (const p of brief) sk[p.s]++;
    const order = [...songs.keys()].filter(i => cnt[i] || sk[i]).sort((a, b) => cnt[b] - cnt[a] || msum[b] - msum[a] || a - b);
    const songNew = new Int32Array(songs.length).fill(-1); order.forEach((o, i) => { songNew[o] = i; });
    const acount = new Uint32Array(artists.length), ams = new Float64Array(artists.length), ask = new Uint32Array(artists.length);
    for (const o of order) { acount[songs[o].a] += cnt[o]; ams[songs[o].a] += msum[o]; ask[songs[o].a] += sk[o]; }
    const aorder = [...artists.keys()].filter(a => acount[a] || ask[a]).sort((a, b) => acount[b] - acount[a] || ams[b] - ams[a] || a - b);
    const artistNew = new Int32Array(artists.length).fill(-1); aorder.forEach((o, i) => { artistNew[o] = i; });
    const albumKeys = new Map(), albums = [];
    const outSongs = order.map(o => {
      const s = songs[o]; let top = '', tv = 0;
      for (const [k, v] of s.votes) if (v > tv) { tv = v; top = k; }
      const cut = top.indexOf('\u0000'); const id = cut < 0 ? '' : top.slice(0, cut), al = cut < 0 ? '' : top.slice(cut + 1);
      const a = artistNew[s.a]; let ai = -1;
      if (al) {
        const key = a + '\u0000' + al.toLowerCase(); ai = albumKeys.get(key);
        if (ai === undefined) { ai = albums.length; albumKeys.set(key, ai); albums.push({ n: al, a, c: 0, s: albums.length, id }); albums[ai].s = -1; }
        albums[ai].c += cnt[o]; if (albums[ai].s < 0) albums[ai].s = songNew[o];
      }
      return { n: s.n, a, al: ai, id, c: cnt[o], ms: msum[o], sk: sk[o], fin: fin[o], f: 0, l: 0 };
    });
    const outArtists = aorder.map(o => ({ n: artists[o].n, c: acount[o], ms: ams[o], sk: ask[o], f: 0, l: 0 }));

    const all = good.concat(brief), n = all.length;
    const A = {
      v: 3, n, nReal: good.length, lite,
      loc: new Int32Array(n), ms: new Uint32Array(n), song: new Uint32Array(n), country: new Uint8Array(n),
      device: new Uint8Array(n), start: new Uint8Array(n), end: new Uint8Array(n), flags: new Uint8Array(n),
      songs: outSongs, artists: outArtists, albums, countries: this.countries.list.slice(), home,
      stats: {
        rows: this.total, dupes, blank: this.blank, brief: brief.length, blips,
        noise: { rows: noise.rows, ms: noise.ms, names: [...noise.names].sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]) },
        podcasts: { n: this.podcasts.n, ms: this.podcasts.ms, shows: [...this.podcasts.shows].sort((a, b) => b[1] - a[1]).slice(0, 8) },
        videos: this.videos, toppedUp, zone: homeZone
      }
    };
    for (let i = 0; i < n; i++) {
      const p = all[i], s = songNew[p.s];
      A.loc[i] = p.loc; A.ms[i] = p.ms; A.song[i] = s; A.country[i] = p.c; A.device[i] = p.d; A.start[i] = p.st; A.end[i] = p.en; A.flags[i] = p.f;
      if (i < good.length) {
        const so = outSongs[s], ar = outArtists[so.a];
        if (!so.f) so.f = p.loc; so.l = p.loc; if (!ar.f) ar.f = p.loc; ar.l = p.loc;
      }
    }
    return A;
  }
}

// Decide what a file is from its name, then feed it in. Returns true if it was useful.
export function feed(builder, name, text) {
  const base = name.split('/').pop();
  const ext = /^(Streaming_History_(Audio|Video)_|endsong_)/i.test(base);
  const acc = /^StreamingHistory(_music_)?_?\d*\.json$/i.test(base) || /^StreamingHistory_music/i.test(base);
  if (!ext && !acc) return false;
  let rows;
  try { rows = JSON.parse(text); } catch { throw new ExportError('BROKEN', `${base} is damaged or was only half downloaded.`); }
  if (!Array.isArray(rows)) return false;
  const video = /_Video_/i.test(base);
  if (rows.length && 'endTime' in rows[0]) for (const r of rows) builder.accountRow(r);
  else for (const r of rows) builder.extendedRow(r, video);
  return true;
}

export const wanted = name => /(^|\/)(Streaming_History_(Audio|Video)_[^/]*|endsong_\d+|StreamingHistory(_music_)?_?\d*)\.json$/i.test(name) && !/__MACOSX/.test(name);

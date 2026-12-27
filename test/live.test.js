import test from 'node:test';
import assert from 'node:assert/strict';
import { Builder } from '../src/data/engine.js';
import { Archive } from '../src/data/archive.js';
import { finder, knows, playsOf, priors, rowsOfListens, sources, trackOf } from '../src/data/live.js';
import { addYear, delivery, extend, rawOf, renew } from '../src/data/restock.js';

const row = (ts, song, artist, ms = 200000, id = song + artist) => ({ ts, platform: 'ios', ms_played: ms, conn_country: 'GB', master_metadata_track_name: song, master_metadata_album_artist_name: artist, master_metadata_album_album_name: 'Album', spotify_track_uri: 'spotify:track:' + id, reason_start: 'trackdone', reason_end: 'trackdone', shuffle: false, offline: false, incognito_mode: false });
const build = rows => { const b = new Builder(); rows.forEach(r => b.extendedRow(r, false)); return new Archive(b.build()); };
const at = (n, h = 12, m = 0) => Date.UTC(2023, 0, 1 + n, h, m) / 1000, iso = s => new Date(s * 1000).toISOString();
// the way ListenBrainz writes down what it copied from Spotify
const lb = (end, t, artists, o = {}) => ({ listened_at: end, track_metadata: { track_name: t, artist_name: artists.join(', '), release_name: 'Album', additional_info: { artist_names: artists, release_artist_names: [o.album || artists[0]], duration_ms: o.dur || 200000, spotify_id: 'https://open.spotify.com/track/' + (o.id || 'zzzzzzzzzzzz'), music_service: 'spotify.com', submission_client: 'listenbrainz' } } });
const scrob = (start, t, a, dur = 200000) => ({ listened_at: start, track_metadata: { track_name: t, artist_name: a, additional_info: { duration_ms: dur, submission_client: 'Web Scrobbler', music_service: 'spotify.com' } } });

test('a diary entry copied from Spotify is stamped when the song ended, and others when it began', () => {
  const [a] = playsOf([lb(at(0), 'T', ['A'])].map(trackOf)), [b] = playsOf([scrob(at(0), 'T', 'A')].map(trackOf)); assert.equal(a.from, at(0) - 200); assert.equal(b.from, at(0));
  const file = build([row(iso(at(0)), 'T', 'A')]), diary = rowsOfListens([lb(at(0), 'T', ['A'])], 'Europe/London'); assert.equal(diary[0].loc, file.loc[0], 'the same play lands on the same second whichever way it came');
});
test('a song cut short counts for the time there was, not its full length', () => {
  const p = playsOf([lb(at(0), 'A', ['X']), lb(at(0) + 90, 'B', ['X']), lb(at(0) + 290, 'C', ['X']), lb(at(0) + 5000, 'D', ['X'])].map(trackOf)); assert.deepEqual(p.map(k => k.ms), [200000, 90000, 200000, 200000]);
  const q = playsOf([scrob(0 + 1e9, 'A', 'X'), scrob(1e9 + 100, 'B', 'X'), scrob(1e9 + 900, 'C', 'X')].map(trackOf)); assert.deepEqual(q.map(k => k.ms), [100000, 200000, 200000]);
});
test('a song by several people is found under the one the file uses', () => {
  const A = build([row(iso(at(0)), 'Duet', 'Main'), row(iso(at(1)), 'Duet', 'Main'), row(iso(at(1, 13)), 'Solo', 'Other')]), k = trackOf(lb(at(3), 'Duet', ['Main', 'Guest'])); assert.equal(k.a, 'Main'); assert.equal(k.by, 'Main, Guest'); assert.equal(A.songs[finder(A).song(k)].n, 'Duet');
  const B = new Archive(extend(rawOf(A), rowsOfListens([lb(at(3), 'Duet', ['Main', 'Guest']), lb(at(3, 14), 'Duet', ['Guest', 'Main'], { album: 'Guest' })], 'Europe/London'))); assert.equal(B.artists.length, 2, 'no new artist called “Main, Guest”'); assert.equal(B.songs[finder(B).song(k)].c, 4);
  assert.equal(trackOf(lb(at(3), 'Hit', ['Someone'], { album: 'Various Artists' })).a, 'Someone');
});
test('the same song under a new name is still found by Spotify’s number', () => { const A = build([row(iso(at(0)), 'Old Name', 'X', 200000, 'aaaaaaaaaaaa')]), k = trackOf(lb(at(2), 'New Name', ['X'], { id: 'aaaaaaaaaaaa' })); assert.equal(finder(A).song(k), 0); assert.equal(new Archive(extend(rawOf(A), rowsOfListens([lb(at(2), 'New Name', ['X'], { id: 'aaaaaaaaaaaa' })], 'UTC'))).songs.length, 1); });
test('the last play in the file is not counted again when the diary has it too', () => { const A = build([row(iso(at(0)), 'A', 'X'), row(iso(at(0, 12, 5)), 'B', 'X', 60000)]), L = [lb(at(0, 12, 5) + 1, 'B', ['X']), lb(at(0, 12, 9), 'C', ['X'])], B = new Archive(extend(rawOf(A), rowsOfListens(L, 'Europe/London'))); assert.equal(B.nReal, 3); assert.equal(B.songs[B.song[2]].n, 'C'); });

const file = days => build(days.map(d => row(iso(at(d)), 'S' + d % 3, 'X')));
test('where the file stops and the diary takes over, and the days nobody wrote down', () => { const A = file([0, 1, 2, 3]), B = new Archive(extend(rawOf(A), rowsOfListens([10, 11, 11.1].map(d => lb(at(0) + d * 86400, 'N' + d, ['Y'])), 'Europe/London'))), s = sources(B); assert.equal(s.fileTo, B.day0 + 3); assert.equal(s.from, B.day0 + 10); assert.equal(s.gap, 6); assert.equal(s.n, 3); assert.equal(s.files, 4); assert.deepEqual([sources(A).n, sources(A).gap], [0, 0]); });
test('a newer file is let in even when the diary runs past it, and nothing after it is lost', () => {
  const old = new Archive(extend(rawOf(file([0, 1, 2, 3])), rowsOfListens([6, 7, 8, 9].map(d => lb(at(d), 'S' + d % 3, ['X'])), 'Europe/London'))), fresh = file([0, 1, 2, 3, 4, 5, 6, 7]); assert.ok(old.day1 > fresh.day1, 'this used to be mistaken for an older file');
  const r = renew(old, fresh); assert.ok(!r.older); assert.equal(r.A.nReal, 10); assert.equal(r.kept, 2); assert.equal(r.swapped, 2); assert.equal(sources(r.A).n, 2); assert.equal(sources(r.A).gap, 0); assert.equal(r.A.day1, old.day1); const d = delivery(old, r.A, r.since, r.to); assert.equal(d.n, 4, 'only what the file itself adds'); assert.equal(d.to, fresh.day1);
  assert.ok(renew(old, file([0, 1])).older, 'a file that really is older is still turned away'); const again = renew(old, file([0, 1, 2, 3])); assert.equal(again.A.nReal, old.nReal, 'the same file again changes nothing'); assert.ok(again.same); assert.ok(!r.same);
});
test('what the file knows about the song that is on', () => {
  const R = []; for (let i = 0; i < 12; i++) R.push(row(iso(at(i * 40)), 'Big', 'X')); for (let i = 0; i < 5; i++) R.push(row(iso(at(i * 30, 15)), 'Mid', 'X')); for (let i = 0; i < 5; i++) R.push(row(iso(at(i * 20, 17)), 'Other', 'Y')); const A = build(R);
  const k = knows(A, trackOf(lb(0, 'Mid', ['X', 'Z']))); assert.equal(k.c, 5); assert.equal(k.no, 6); assert.equal(k.now, 2); assert.equal(k.artist, 'X'); assert.equal(k.first, A.day0); assert.equal(k.best[0], 2023); assert.equal(knows(A, trackOf(lb(0, 'Mid', ['X'])), 2).no, 8); const b = knows(A, trackOf(lb(0, 'Big', ['X']))); assert.equal(b.rank, 1); assert.equal(b.next, null);
  const n = knows(A, trackOf(lb(0, 'Never', ['X']))); assert.equal(n.s, -1); assert.equal(n.no, 1); assert.equal(n.ac, 17); const z = knows(A, trackOf(lb(0, 'Never', ['Nobody']))); assert.equal(z.a, -1); assert.equal(z.no, 1);
});
test('half-written diary entries do no harm', () => { for (const l of [{}, { listened_at: 5 }, { track_metadata: {} }, { listened_at: 'x', track_metadata: { track_name: 4, additional_info: { artist_names: 'no', duration_ms: 'x' } } }]) assert.doesNotThrow(() => playsOf([trackOf(l)])); assert.equal(rowsOfListens([{}, { listened_at: 5 }], 'UTC').length, 0); });
test('a remaster is not called new to you', () => {
  const A = build([row(iso(at(0)), 'Dreams - 2004 Remaster', 'FM'), row(iso(at(1)), 'Dreams - 2004 Remaster', 'FM'), row(iso(at(2)), 'Dreams (Live)', 'FM'), row(iso(at(3)), 'Go', 'FM')]), k = knows(A, trackOf(lb(0, 'Dreams', ['FM']))); assert.equal(k.c, 0); assert.deepEqual([k.near.n, k.near.c], ['Dreams - 2004 Remaster', 2]);
  assert.equal(knows(A, trackOf(lb(0, 'Go', ['FM']))).near, undefined); assert.equal(knows(A, trackOf(lb(0, 'Dreamer', ['FM']))).near, undefined); assert.equal(knows(A, trackOf(lb(0, '(Interlude)', ['FM']))).near, undefined);
});
test('counts in a list go up play by play, whether or not the plays are on the shelves yet', () => {
  const A = build([row(iso(at(0)), 'S', 'X'), row(iso(at(1)), 'S', 'X')]), L = [at(5), at(5) + 300, at(5) + 600].map(t => lb(t, 'S', ['X'])), plays = playsOf(L.map(trackOf)), q = priors(A, plays); assert.deepEqual(plays.map(p => q.of(p)), [2, 3, 4]); assert.equal(q.now(plays[0]), 5); assert.equal(q.waiting, 3);
  const B = new Archive(extend(rawOf(A), rowsOfListens(L, 'Europe/London'))), q2 = priors(B, plays); assert.deepEqual(plays.map(p => q2.of(p)), [2, 3, 4], 'the same after they are added'); assert.equal(q2.now(plays[0]), 5); assert.equal(q2.waiting, 0);
});
const year = rows => { const b = new Builder(); rows.forEach(([d, t, a]) => b.accountRow ? b.accountRow({ endTime: new Date(at(d) * 1000).toISOString().slice(0, 16).replace('T', ' '), trackName: t, artistName: a, msPlayed: 200000 }) : 0); return new Archive(b.build()); };
test('a one-year file is a file, not a diary, and it beats the diary for the days it covers', () => {
  const full = file([0, 1, 2, 3]), acc = year([[2, 'S2', 'X'], [5, 'S1', 'X'], [6, 'Acc', 'Z'], [8, 'S0', 'X']]); assert.ok(acc.lite); const a = addYear(full, acc), s = sources(a.A); assert.equal(s.n, 0, 'nobody with no diary is told they have one'); assert.equal(s.fileTo, a.A.day0 + 8); assert.equal(s.files, 7);
  const di = new Archive(extend(rawOf(full), rowsOfListens([6, 7, 10].map(d => lb(at(d), 'D' + d, ['Q'], { id: 'diarysong' + d })), 'Europe/London'))), r = addYear(di, acc), q = sources(r.A); assert.equal(q.n, 1, 'only the diary play after the file is left'); assert.equal(q.files, 7); assert.equal(r.swapped, 2); assert.equal(r.A.nReal, 8);
  const byName = n => r.A.songs.find(x => x.n === n); assert.equal(byName('D6').c, 0); assert.equal(byName('D10').c, 1); assert.equal(r.A.songs.reduce((x, y) => x + y.c, 0), r.A.nReal); assert.equal(r.A.artists.reduce((x, y) => x + y.c, 0), r.A.nReal); for (let i = 1; i < r.A.nReal; i++) assert.ok(r.A.loc[i] >= r.A.loc[i - 1]);
  const n = renew(r.A, file([0, 1, 2, 3, 4, 5, 6, 7])); assert.ok(!n.older && !n.same); assert.deepEqual([sources(n.A).n, sources(n.A).files], [1, 9], 'the later play from the one-year file stays, and so does the later diary play'); assert.equal(addYear(full, year([[1, 'S1', 'X']])), null);
});

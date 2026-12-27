import { h, cover, clear, icon } from './dom.js';
import { num, fmtDay, dayOf, monthName, ymd } from '../data/archive.js';
export function parseDate(q) {
  q = q.trim().toLowerCase(); let m = q.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if (m) return dayOf(+m[1], m[2] - 1, +m[3]); m = q.match(/^(\d{1,2})[\/. ](\d{1,2})[\/. ](\d{2,4})$/); if (m) return dayOf(+m[3] < 100 ? 2000 + +m[3] : +m[3], m[2] - 1, +m[1]);
  m = q.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,})\s+(\d{4})$/); if (m) for (let i = 0; i < 12; i++) if (monthName(i).toLowerCase().startsWith(m[2])) return dayOf(+m[3], i, +m[1]); return null;
}
export function openSearch(app) {
  const A = app.A, out = h('div.list'), inp = h('input', { type: 'search', placeholder: 'A song, an artist, or a date', 'aria-label': 'Search songs, artists, albums or a date', autocomplete: 'off', spellcheck: 'false' }); let shut;
  const pick = (k, i) => { shut(); app.open(k, i); };
  const row = (song, a, b, c, go) => h('button.row1', { type: 'button', onclick: go }, song === null ? h('span.cover', { style: { background: '#E9A63A' } }) : cover(app, song), h('span.nm', h('b', a), h('span', b)), h('span.vl', c));
  const draw = () => {
    clear(out); const q = inp.value; if (!q.trim()) { out.append(h('p.small', 'Try a song you had forgotten, or a day: 14 February 2023.')); return; }
    const d = parseDate(q); if (d !== null && d >= A.day0 && d <= A.day1) out.append(row(null, fmtDay(d, { wd: true }), 'Open this day', num(A.dayCount[d - A.day0]) + ' plays', () => { shut(); app.day(d); }));
    const y = q.trim().match(/^(20\d\d)$/); if (y && +y[1] >= A.y0 && +y[1] <= A.y1) out.append(row(null, y[1], 'Open this year', '', () => { shut(); app.go('years', y[1]); }));
    const r = A.search(q, 7); r.artists.slice(0, 4).forEach(i => out.append(row(app.topSong('artist', i), A.artists[i].n, 'Artist', num(A.artists[i].c) + ' plays', () => pick('artist', i))));
    r.songs.forEach(i => out.append(row(i, A.songs[i].n, A.artists[A.songs[i].a].n, num(A.songs[i].c) + (A.songs[i].c === 1 ? ' play' : ' plays'), () => pick('song', i))));
    r.albums.slice(0, 3).forEach(i => out.append(row(A.albums[i].s, A.albums[i].n, 'Album, ' + A.artists[A.albums[i].a].n, num(A.albums[i].c) + ' plays', () => pick('album', i))));
    if (!out.children.length) out.append(h('p', 'Nothing by that name in this archive.'));
  };
  inp.addEventListener('input', () => { draw(); app.sound.play('key', { vol: .3, rate: .92 + Math.random() * .16 }); }); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const b = out.querySelector('button'); b && b.click(); } if (e.key === 'ArrowDown') { e.preventDefault(); const b = out.querySelector('button'); b && b.focus(); } });
  out.addEventListener('keydown', e => { const l = [...out.querySelectorAll('button')], i = l.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); l[Math.min(l.length - 1, i + 1)].focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); i > 0 ? l[i - 1].focus() : inp.focus(); } });
  shut = app.modal(h('div.box', h('div', { style: { display: 'grid', gridTemplateColumns: '1fr auto', gap: '10px', alignItems: 'center' } }, inp, h('button.sq', { type: 'button', 'aria-label': 'Close search', style: { boxShadow: 'none' }, onclick: () => shut() }, icon('x'))), out)); draw();
}

import { h, cover, btn, clear, svg } from './dom.js';
import { num, hours, fmtDay, plural, pct, countryName, ymd } from '../data/archive.js';
import geo from '../data/geo.json' with { type: 'json' };
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import { Scene, sign, asset } from '../shop/scene.js';
import { arrive, head, onsee, pin, row, section, sleeve, sticker, tape, tilt, note } from '../shop/bits.js';
let world; const loadMap = () => world ||= import('world-atlas/countries-110m.json').then(m => m.default || m), id3 = k => String(geo[k] ? geo[k][2] : 0).padStart(3, '0');
const TAPES = ['red', 'cream', 'teal', 'mustard', 'ink'];

// a printed map: places you have played music in are coloured, home is brightest
async function map(P, home, { w = 960, h: H = 500, pins = true, labels, onpick } = {}) {
  const W = await loadMap(), F = feature(W, W.objects.countries).features.filter(f => f.id !== '010'), pr = geoNaturalEarth1().fitExtent([[-w * .035, 6], [w * 1.03, H - 6]], { type: 'FeatureCollection', features: F }), path = geoPath(pr), on = new Map(P.map(p => [id3(p.code), p])), s = svg('svg', { viewBox: `0 0 ${w} ${H}`, role: 'img', 'aria-label': `World map with ${plural(P.length, 'country', 'countries')} coloured in`, class: 'wmap' });
  F.forEach(f => { const p = on.get(String(f.id).padStart(3, '0')), e = svg('path', { d: path(f) || '', class: p ? (p.code === home ? 'home' : 'been') : 'not' }); if (p) { const t = svg('title', {}); t.textContent = `${p.name}: ${plural(p.n, 'play')}`; e.append(t); if (onpick) e.addEventListener('click', () => onpick(p)); } s.append(e); });
  if (pins) { const mx = Math.log(1 + P[0].n); [...P].reverse().forEach((p, i) => { const g = geo[p.code]; if (!g) return; const [x, y] = pr([g[0], g[1]]), r = 4 + 9 * Math.log(1 + p.n) / mx, G = svg('g', { class: 'pn', transform: `translate(${x} ${y})`, style: `--i:${P.length - i}` }, svg('g', { class: 'pd' }, svg('ellipse', { cx: r * .5, cy: r * .25, rx: r * .8, ry: r * .35, fill: '#0005' }), svg('path', { d: `M0 0L${-r * .16} ${-r * 1.5}h${r * .32}z`, fill: '#777' }), svg('circle', { cx: 0, cy: -r * 1.9, r, fill: p.code === home ? '#F2B632' : '#D6301F' }), svg('circle', { cx: -r * .3, cy: -r * 2.2, r: r * .28, fill: '#fff9' }))); const t = svg('title', {}); t.textContent = `${p.name}: ${plural(p.n, 'play')}`; G.append(t); if (onpick) G.addEventListener('click', () => onpick(p)); s.append(G); }); } return s;
}

export const places = {
  id: 'places', label: 'Places',
  build(app) {
    const A = app.A, P = A.places(), nm = s => app.nameOf(s), home = A.countries[A.home];
    if (!P.length) { const sc = new Scene(app, 'places', sc => { sign(sc, { main: 'Places', under: 'Nothing on the map yet' }); const f = h('div.mapf'); sc.put('map', f, { w: 960, h: 520 }); loadMap().then(() => map([], '', { pins: false })).then(s => f.append(s)); }); return { el: h('div', h('section.hero', sc.el), section('cork', 'why', head('Your file does not say where you were', 'The one-year export leaves places out. Ask Spotify for “Extended streaming history” and this fills up with pins, trips and the songs that went with you.'))), leave() { sc.gone(); } }; }
    const trips = A.trips(), best = [...trips].sort((a, b) => b.n - a.n).slice(0, 14).sort((a, b) => a.from - b.from), away = P.filter(p => p.code !== home), awayN = away.reduce((a, p) => a + p.n, 0), nameT = t => { const l = [...t.legs].sort((a, b) => b.n - a.n).map(l => countryName(A.countries[l.c])); return l.length > 3 ? l.slice(0, 3).join(', ') + ' and more' : l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]; };
    const hb = t => { const s = nameT(t); return h(s.length > 24 ? 'b.two' : 'b', { style: { '--fs': Math.min(1, 15 / s.length).toFixed(3) } }, s); };
    const sc = new Scene(app, 'places', sc => {
      sign(sc, { over: 'Music has been played in', main: P.length === 1 ? 'One country' : `${num(P.length)} countries`, under: P.length === 1 ? `All of it in ${P[0].name}` : `${pct(P[0].n, A.nReal)} of it at home, ${plural(awayN, 'play')} away` }); const f = h('div.mapf'); sc.put('map', f, { w: 960, h: 520 }); map(P, home, { h: 500 }).then(s => { f.append(s); requestAnimationFrame(() => s.classList.add('go')); }); sc.hot('map', 'See the big map', () => app.scrollTo(s2));
      const recent = [...best].reverse(); [0, 1, 2, 3].forEach(i => { const t = recent[i]; if (!t || !sc.has('tape' + i)) return; sc.put('tape' + i, h('button.jl', { type: 'button', onclick: () => app.scrollTo(cards.get(t)) }, hb(t), h('span', fmtDay(t.d0, { short: true }).split(' ').slice(1).join(' '))), { w: 300, h: 138 }); });
    }, { label: 'The travel corner', lift: .1 });

    /* the map */
    const info = h('div.mapinfo', { 'aria-live': 'polite' }), tell = p => { clear(info).append(h('h3', p.name), h('p', h('b', plural(p.n, 'play')), ` over ${plural(p.days, 'day')}, ${hours(p.ms)} hours.`), h('div.top3', p.top.slice(0, 3).map(t => sleeve(app, app.topSong('artist', t.i), { kind: 'artist', id: t.i, label: `${A.artists[t.i].n}, ${plural(t.c, 'play')} in ${p.name}` }))), h('p', `Mostly ${A.artists[p.top[0].i].n}.`)); }, big = h('div.bigmap'); map(P, home, { w: 1200, h: 620, onpick: tell }).then(s => { big.append(s); onsee(s, () => s.classList.add('go')); }); tell(away[0] || P[0]);
    const tags = h('div.bags'), all = n => { tags.replaceChildren(...P.slice(0, n).map((p, i) => h('button.bag', { type: 'button', style: { '--r': tilt(p.name, 1.6) + 'deg' }, onclick: () => { tell(p); app.sound.play('paper', { vol: .6 }); if (!app.wide) app.scrollTo(info); } }, h('i', p.code), h('span', h('b', p.name), h('small', `${plural(p.days, 'day')}. Mostly ${A.artists[p.top[0].i].n}`)), h('em', num(p.n))))); if (P.length > n) tags.append(btn(`Show all ${P.length}`, () => all(999), 'line')); }; all(12);
    const s2 = section('paper', 'map', h('div.sheetp.mapsheet', tape(2), h('div.split.mp', big, info)), h('div.bagsw', head('Baggage labels', `Every country, by plays. ${away.length ? `Outside ${countryName(home)}, ${away[0].name} heard the most.` : ''}`), tags));

    /* trips */
    const cards = new Map(), tp = h('div.trips', best.map((t, i) => { const c = TAPES[i % TAPES.length], y0 = ymd(t.d0)[0], e = h('article.trip', h('div.tp', { style: { backgroundImage: `url("${asset('tape-' + c)}")` } }, h('div.jl', hb(t), h('span', `${fmtDay(t.d0, { short: true, year: false })} to ${fmtDay(t.d1, { short: true })}`))), h('div.jcard', h('h3', nameT(t)), h('p', `${fmtDay(t.d0, { year: ymd(t.d1)[0] !== y0 })} to ${fmtDay(t.d1)}. ${plural(t.n, 'play')} and ${hours(t.ms)} hours in ${plural(t.days, 'day')}.`), h('ol', t.songs.map((s, k) => h('li', h('button', { type: 'button', onclick: () => { app.sound.play('tape'); app.select('song', s.i, { play: true }); } }, h('i', String(k + 1)), cover(app, s.i, 64), h('span', h('b', nm(s.i)), h('small', app.artistOf(s.i))), h('em', '×' + num(s.c)))))), h('button.opn', { type: 'button', onclick: () => app.day(t.d0) }, 'Open the first day'))); cards.set(t, e); arrive(e, i % 2 ? 'right' : 'left', { vars: { duration: .7 } }); return e; }));
    const s3 = best.length ? section('wood', 'trips', head('Trip tapes', `${plural(trips.length, 'trip')} left a mark in your listening. ${trips.length > best.length ? `Here are the ${best.length} with the most music` : 'Here is each one'}, with the songs that went too.`), tp) : null;
    return { el: h('div', h('section.hero', sc.el), s2, s3), leave() { sc.gone(); } };
  }
};

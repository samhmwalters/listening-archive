import gsap from 'gsap';
import { h, btn, cover, clear, icon } from './dom.js';
import { num, hours, fmtDay, fmtTime, plural, ymd, dayOf } from '../data/archive.js';
import { film } from './film.js';
import { openCount } from './count.js';
import { restock } from './file.js';
import { onNow } from './now.js';
import * as store from '../data/store.js';
import { opened, today } from '../data/daily.js';
import { drawPrint } from '../shop/prints.js';
import { Scene, sign, face } from '../shop/scene.js';
import { arrive, disc, head, note, onsee, pin, price, receipt, roll, section, sleeve, sticker, still, swing, tape, tilt } from '../shop/bits.js';

const WORDS = ['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export function weeksOf(A) {
  return A.memo('weeks', () => {
    const w0 = Math.floor((A.day0 + 3) / 7), W = Math.floor((A.day1 + 3) / 7) - w0 + 1, n = new Uint32Array(W), ms = new Float64Array(W), top = new Int32Array(W).fill(-1); let i = 0;
    for (let w = 0; w < W; w++) { const c = new Map(); let b = 0; while (i < A.nReal && Math.floor((A.dayAt(i) + 3) / 7) - w0 === w) { const s = A.song[i], k = (c.get(s) || 0) + 1; c.set(s, k); if (k > b) { b = k; top[w] = s; } n[w]++; ms[w] += A.ms[i]; i++; } }
    return { w0, W, n, ms, top, max: Math.max(...n) };
  });
}

// the record player on the counter: press it and it plays you something you once played
export function player(app, sc, { onplay } = {}) {
  const lab = h('div.plabel', h('i.spin')), box = sc.put('label', lab, { w: 200, h: 200, plain: true }), spin = lab.firstChild; if (!box) return null;
  const set = song => { clear(spin); if (song === undefined) { spin.append(h('b', 'The Listening'), h('b', 'Archive'), h('small', `${num(app.A ? app.A.nReal : 0)} plays`)); spin.style.background = '#E9A63A'; } else { spin.style.background = app.catalog.css(song); app.withArt(song, u => { spin.style.background = `url("${u}") center/cover`; }); } spin.append(h('u')); }; set();
  const off = app.on('clip', (s, song) => { lab.classList.toggle('on', s === 'playing' || s === 'finding'); if (s === 'playing') { set(song); if (sc.arm && !sc.arm.i) sc.arm.drop(); } if (s === 'idle' || s === 'ended' || s === 'none') sc.arm && sc.arm.lift(); }); sc.off.push(off); if (app.sound.playing) { set(app.sound.song); lab.classList.add('on'); }
  return { set, async drop(song) { app.sound.play('drop', { vol: .7 }); set(song); lab.classList.add('on'); sc.arm && sc.arm.drop(); }, tick() { if (app.sound.playing && sc.arm) sc.arm.track(app.sound.progress); } };
}

export const overview = {
  id: 'overview', label: 'Overview',
  build(app) {
    const A = app.A, last = A.nReal - 1, nm = s => app.nameOf(s), ar = s => app.artistOf(s), S = A.stories(), P = A.places(), Y = [ymd(A.day0)[0], ymd(A.day1)[0]]; let deck, now;

    /* the counter */
    const say = h('div.say', { 'aria-live': 'polite' }), hello = () => {
      // something different every day: what was on this same date in another year, and whether the parcel is still waiting
      const t = today(), [ty, tm, td] = ymd(t), other = A.onThisDay(tm, td).filter(o => ymd(o.day)[0] < ty), o = other.length && other[t % other.length], open = opened('mine', app.example, t), l = o && A.tally('song', ...A.dayPlays(o.day))[0], n = o && ty - ymd(o.day)[0];
      clear(say).append(h('b', app.example ? 'Welcome in.' : 'Welcome back.'), l ? ` ${n === 1 ? 'A year' : `${WORDS[n] || n} years`} ago today you mostly played ${nm(l.i)}. ` : ` Everything you have played since ${Y[0]} is in here somewhere. `, h('button', { type: 'button', onclick: () => app.go('today') }, open ? 'What else is new today' : 'Today’s parcel is in')); }; hello();
    const needle = () => {
      const i = Math.floor(Math.random() * A.nReal), day = A.dayAt(i), s = A.song[i], k = A.dayCount[day - A.day0]; deck && deck.drop(s); app.select('song', s, { play: true, quiet: true }); if (now) { now.replaceChildren(face1(s)); }
      clear(say).append(h('b', fmtDay(day, { wd: true }) + ', ' + fmtTime(A.loc[i])), ` You put on ${nm(s)} by ${ar(s)}, one of ${plural(k, 'play')} that day. `, h('button', { type: 'button', onclick: () => app.day(day) }, 'Go to that day')); if (!still) gsap.from(say, { rotation: '-=3', y: 14, duration: .5, ease: 'back.out(2)', clearProps: 'transform' });
    };
    const top = A.tally('song').slice(0, 3), face1 = s => h('button.face', { type: 'button', 'aria-label': `Now playing: ${nm(s)}. Open it`, onclick: () => app.open('song', s) }, cover(app, s, 300)), albs = A.tally('artist').slice(0, 9).map(t => app.topSong('artist', t.i)).filter(s => !top.some(t => t.i === s));
    const sc = new Scene(app, 'overview', sc => {
      sign(sc, { over: 'Now holding', main: `${num(A.nReal)} plays`, under: `${hours(A.totalMs)} hours of music, ${Y[0]} to ${Y[1]}` });
      top.forEach((t, i) => face(sc, 'top' + i, t.i, { sticker: price(num(t.c), i ? 'plays' : 'Your no. 1'), label: `Number ${i + 1}, ${nm(t.i)} by ${ar(t.i)}, ${plural(t.c, 'play')}`, onclick: () => app.open('song', t.i) }));
      now = sc.put('now', face1(app.sel ? app.sel.song : A.song[last])); face(sc, 'near', albs[0]); face(sc, 'near2', albs[1]); deck = player(app, sc); sc.hot('record', 'Drop the needle somewhere random', needle, { grow: .1 });
    }, { label: 'The shop counter' });
    // while something plays, the note does the job of the small player box, which would otherwise sit on the tonearm
    const drop = btn('Drop the needle', needle), lift = btn('Lift the needle', () => app.sound.stop(), 'line'), reel = btn('Play the film', () => film(app), 'line'), turn = () => { const on = app.sound.playing || app.sound.state === 'finding'; drop.textContent = on ? 'Another one' : 'Drop the needle'; lift.hidden = !on; reel.hidden = on; }, offTurn = app.on('clip', turn); turn(); let near;
    const s1 = h('section.hero', sc.el, h('div.till', h('div.card0', tape(2), onNow(app), say, h('div.btns', drop, lift, reel))));

    /* the receipt */
    const music = () => app.go('music'), rows = [['Plays', num(A.nReal), music], ['Hours', hours(A.totalMs), music], ['Played back to back', plural(Math.round(A.totalMs / 864e5), 'day'), () => app.go('habits')], ['Songs', num(A.nSongs), music], ['Artists', num(A.nArtists), music], A.nAlbums > 0 && ['Albums', num(A.nAlbums), music], ['Days with any music', num(A.dayCount.reduce((x, v) => x + (v > 0), 0)), () => app.go('days')], P.length > 1 && ['Countries', num(P.length), () => app.go('places')], ['Sittings', num(A.sessions().length), () => app.go('habits')]].filter(Boolean);
    const W = weeksOf(A), code = h('div.barcode', { role: 'img', 'aria-label': `A barcode made of ${num(W.W)} weeks: the busier the week, the thicker the line` }); { const N = Math.min(W.W, 96), per = W.W / N; for (let i = 0; i < N; i++) { let m = 0; for (let j = Math.floor(i * per); j < Math.max(Math.floor(i * per) + 1, (i + 1) * per); j++) m += W.n[j] || 0; code.append(h('i', { style: { flexGrow: (.25 + 2.4 * Math.sqrt(m / per / W.max)).toFixed(2) } })); } }
    const rc = receipt('The Listening Archive', rows, { head: [`${fmtDay(A.day0)}`, h('br'), `to ${fmtDay(A.day1)}`], foot: [h('p.rt', h('span', 'Total to pay'), h('b', 'Nothing')), code, h('p.rs', 'Barcode: your weeks, first to last'), h('p.rs', 'Thank you. Please come again.')] });
    onsee(rc, now => { if (now) return; rc.classList.add('print'); let k = 0; const n = 9, t = setInterval(() => { app.sound.play(k < n ? 'print' : 'printend', { vol: .5 }); if (++k > n) { clearInterval(t); app.sound.play('tear', { vol: .6 }); } }, 200); }, '0px 0px -30% 0px');
    const framed = (t, i, line) => { const s = A.song[i], b = h('div.framed', { style: { '--r': tilt(t, 1.6) + 'deg' } }, h('button.fr', { type: 'button', 'aria-label': `${t}: ${nm(s)} by ${ar(s)}. Play a clip`, onclick: () => app.select('song', s, { play: true }) }, cover(app, s, 300)), h('div.plate', h('b', t), h('span', `${nm(s)}, ${ar(s)}`), h('span', `${fmtDay(A.dayAt(i), { wd: true })}, ${fmtTime(A.loc[i])}`))); return b; };
    const s2 = section('wood', 'total', h('div.split', h('div.printer', h('i.slot0', { 'aria-hidden': 'true' }), rc), h('div.side', head('The whole lot, on one receipt', 'Press any line to go and see where it came from.'), h('div.btns', btn('Save it as a picture', () => app.go('share', 'receipt')), btn('How this is counted', () => openCount(app), 'line')), h('div.frames', framed('First ever play', 0), framed('Latest play', last)))));

    /* one spine for every week */
    const wk = h('div.wk', { 'aria-live': 'polite' }), rack = h('div.rack', { role: 'slider', tabIndex: 0, 'aria-label': 'Your weeks, in order', 'aria-valuemin': 0, 'aria-valuemax': W.W - 1 }); let cur = -1; const els = [];
    const lay = () => {
      const w = rack.clientWidth; if (!w) return; const R = innerWidth > 1100 ? 4 : innerWidth > 640 ? 6 : 9, tot = W.n.reduce((a, v) => a + Math.max(v, W.max * .05), 0), per = tot / R; clear(rack); els.length = 0; let r = -1, sum = 0, line, yr = 0;
      for (let q = 0; q < W.W; q++) { const v = Math.max(W.n[q], W.max * .05), row = Math.min(R - 1, Math.floor((sum + v / 2) / per)); if (row !== r) { r = row; line = h('div.plank'); rack.append(line); } sum += v; const y = ymd(Math.min(A.day1, (W.w0 + q) * 7))[0], e = h('i' + (W.n[q] ? '' : '.none'), { style: { flexGrow: v.toFixed(1), '--h': 88 + (q * 37 % 11) + '%' } }); e.q = q; if (W.n[q]) e.style.background = app.catalog.css(W.top[q]); if (y !== yr) { yr = y; e.append(h('span', String(y))); } els.push(e); line.append(e); }
      if (cur >= 0) els[cur].classList.add('on');
    };
    const setW = (q, quiet) => {
      if (q === cur || q < 0 || q >= W.W) return; els[cur] && els[cur].classList.remove('on'); cur = q; els[q] && els[q].classList.add('on'); const d = (W.w0 + q) * 7 - 3, s = W.top[q]; clear(wk);
      if (W.n[q]) wk.append(sleeve(app, s, { px: 300 }), h('div', h('h3', `Week of ${fmtDay(d)}`), h('p', h('b', plural(W.n[q], 'play')), `, ${hours(W.ms[q])} hours.`), h('p', 'Mostly ', h('b', nm(s)), ` by ${ar(s)}.`))); else wk.append(h('div', h('h3', `Week of ${fmtDay(d)}`), h('p', 'Nothing. An empty space on the shelf.')));
      rack.setAttribute('aria-valuenow', q); rack.setAttribute('aria-valuetext', `Week of ${fmtDay(d)}: ${plural(W.n[q], 'play')}`); if (!quiet) app.sound.tick(.3);
    };
    rack.addEventListener('pointermove', e => { const q = e.target.closest('i'); if (q && q.q !== undefined) setW(q.q); }); rack.addEventListener('click', e => { const q = e.target.closest('i'); if (q && q.q !== undefined) { setW(q.q); if (W.n[cur]) app.select('song', W.top[cur], { play: true }); } }); rack.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 13, PageDown: -13 }[e.key]; if (k) { e.preventDefault(); setW(Math.max(0, Math.min(W.W - 1, cur + k))); } if (e.key === 'Enter' && W.n[cur]) app.select('song', W.top[cur], { play: true }); });
    const s3 = section('paper', 'weeks', head('Your life in weeks', `One record for each of ${num(W.W)} weeks. The thicker the spine, the more you played, and the colour is whatever you played most.`, { cls: 'on' }), h('div.weeks', rack, wk)), ro = new ResizeObserver(() => { const w = rack.clientWidth; if (w !== lay.w) { lay.w = w; lay(); if (cur < 0) setW(W.n.indexOf(W.max), true); } }); ro.observe(rack);
    const tint = app.on('colors', () => els.forEach(e => { if (W.n[e.q]) e.style.background = app.catalog.css(W.top[e.q]); }));

    /* the noticeboard */
    const o = S.obs[0], b = A.busiest(), g = A.week(), fl = g.flat(), bi = fl.indexOf(Math.max(...fl)), sk = A.streak(), card = (title, big, text, go, extra, i) => h('button.flyer.f' + i, { type: 'button', onclick: go, style: { '--r': tilt(title, 3) + 'deg' } }, pin(['red', 'yellow', 'blue'][i % 3]), h('small', title), h('b', big), h('p', text), extra);
    const cards = [o && card('Obsession', `${num(o.n)} plays in 30 days`, `${nm(o.s)} by ${ar(o.s)}. Nothing else has ever come close.`, () => app.go('stories'), cover(app, o.s, 300), 0), card('Busiest day', plural(b.n, 'play'), `${fmtDay(b.day, { wd: true })}. That is ${hours(b.ms)} hours in one day.`, () => app.day(b.day), cover(app, A.song[A.dayPlays(b.day)[0]], 300), 1), card('Longest run', plural(sk.days, 'day'), `Music every single day, from ${fmtDay(sk.from, { short: true })} to ${fmtDay(sk.to, { short: true })}.`, () => app.go('days'), h('div.runup', { 'aria-hidden': 'true', style: { gridTemplateColumns: `repeat(${Math.max(7, Math.ceil(Math.sqrt(sk.days * 1.1)))}, 1fr)`, gap: sk.days > 300 ? '1.5px' : '3px' } }, Array.from({ length: Math.min(4000, sk.days) }, () => h('i'))), 2), P.length > 1 && card('Well travelled', plural(P.length, 'country', 'countries'), `Furthest down the list: ${P[P.length - 1].name}, with ${plural(P[P.length - 1].n, 'play')}.`, () => app.go('places'), h('div.codes', { 'aria-hidden': 'true' }, P.slice(0, 24).map(p => h('i', p.code))), 3), card('Try the back room', 'Five games', 'About your own music. You would think that makes them easy.', () => app.go('games'), h('div.gq', { 'aria-hidden': 'true' }, '?'), 4)].filter(Boolean);
    const board = h('div.flyers', cards); arrive(board, 'drop', { items: '.flyer', stagger: .11, vars: { transformOrigin: '50% 0' }, then: () => cards.forEach((_, i) => setTimeout(() => app.sound.play('click', { vol: .4 }), 380 + i * 110)) });
    const s4 = section('cork', 'board', head('On the noticeboard'), board);

    /* something to take home */
    const cv = h('canvas', { width: 1200, height: 744, role: 'img', 'aria-label': 'Your calling card' }), cc = h('button.callc', { type: 'button', 'aria-label': 'Your calling card. Make a picture of it', onclick: () => app.go('share', 'card') }, cv), s5 = section('wood', 'card', h('div.split.even.takeh', cc, h('div.side', head('Your card', app.example ? 'Every regular gets one. Yours would have you on it.' : 'Every regular gets one. Put your name on it and send it to somebody, or make a poster, a record sleeve or a tape.'), h('div.btns', btn('Make a picture', () => app.go('share', 'card')), btn('More to share', () => app.go('share'), 'line')), restock(app, { plain: true }))));
    onsee(cc, () => drawPrint(app, cv, 'card', { bare: true, W: 1200, H: 744, name: app.example ? '' : store.pref.get('name', '') }).catch(() => {}), '200px'); if (!still) arrive(cc, 'drop');

    return { el: h('div', s1, s2, s3, s4, s5), needle, tick() { deck && deck.tick(); const n = scrollY < innerHeight * .45; if (n !== near) document.body.classList.toggle('atdeck', near = n); }, pause() { near = undefined; }, leave() { document.body.classList.remove('atdeck'); offTurn(); sc.gone(); ro.disconnect(); tint(); } };
  }
};

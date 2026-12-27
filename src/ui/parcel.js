// Today's parcel: a record in brown paper. Every wrong guess tears some off.
import gsap from 'gsap';
import { h, btn, clear, icon } from './dom.js';
import { fold, fmtDay, num, plural, hours } from '../data/archive.js';
import { SHARED } from '../data/shared.js';
import * as D from '../data/daily.js';
import { asset } from '../shop/scene.js';
import { disc, still, tape } from '../shop/bits.js';
import { share, SITE } from '../games/shared.js';
import { size } from '../net/catalog.js';

// append, leaving out anything that is not there
const put = (el, ...kids) => { el.append(...kids.flat().filter(k => k || k === 0)); return el; };
const Q = 900, TEARS = [
  { cut: [[.58, -.03], [.71, .1], [.86, .17], [1.03, .37]], to: [[1.03, -.03]], go: [1, -.5] },
  { cut: [[-.03, .6], [.11, .7], [.2, .86], [.41, 1.03]], to: [[-.03, 1.03]], go: [-1, .6] },
  { cut: [[1.03, .28], [.81, .4], [.73, .58], [.84, .76], [1.03, .88]], to: [], go: [1, .3] },
  { cut: [[-.03, .43], [.17, .36], [.33, .2], [.44, -.03]], to: [[-.03, -.03]], go: [-1, -.4] },
  { cut: [[.25, 1.03], [.34, .78], [.52, .67], [.76, .75], [.94, 1.03]], to: [], go: [.2, 1] }];
// a ragged line between points
const rag = (P, R, k) => { const out = []; for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], n = 13; for (let j = 0; j < n; j++) { const t = j / n; out.push([(a[0] + (b[0] - a[0]) * t + (R() - .5) * k) * Q, (a[1] + (b[1] - a[1]) * t + (R() - .5) * k) * Q]); } } const z = P[P.length - 1]; out.push([z[0] * Q, z[1] * Q]); return out; };
const path = (x, L, to) => { x.beginPath(); [...L, ...to.map(p => [p[0] * Q, p[1] * Q])].forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); };

export function wrapped(seed) {
  const cv = h('canvas', { width: Q, height: Q }), x = cv.getContext('2d'), str = h('img.pcs', { src: asset('parcel-string'), alt: '' }), pic = h('div.under'), el = h('div.pcl', { 'aria-hidden': 'true' }, pic, cv, str), R = D.rng(seed), im = new Image(); let n = 0, ready = false, bare = false; const wait = [];
  x.fillStyle = '#B4814C'; x.fillRect(0, 0, Q, Q); im.onload = () => { x.drawImage(im, 0, 0, Q, Q); ready = true; wait.splice(0).forEach(f => f()); }; im.onerror = () => { ready = true; wait.splice(0).forEach(f => f()); }; im.src = asset('parcel-kraft');
  const fly = (c, [gx, gy], far = 1) => { el.append(c); gsap.to(c, { x: gx * 150 * far, y: `+=${gy * 60 - 30}`, rotation: gx * 16, duration: .32, ease: 'power2.out' }); gsap.to(c, { y: '+=620', x: `+=${gx * 60}`, rotation: `+=${gx * 50}`, opacity: 0, duration: 1.1, delay: .24, ease: 'power2.in', onComplete: () => c.remove() }); };
  function cut(quiet) {
    const t = TEARS[n++]; if (!t) return; const L = rag(t.cut, R, .034), rim = rag(t.cut.map(([a, b]) => [a - t.go[0] * .022, b - t.go[1] * .022]), R, .026);
    if (!quiet && !still) { const p = h('canvas.bit', { width: Q, height: Q }), y = p.getContext('2d'); y.save(); path(y, L, t.to); y.clip(); y.drawImage(cv, 0, 0); y.restore(); fly(p, t.go); }
    x.save(); x.globalCompositeOperation = 'source-atop'; path(x, rim, t.to); x.fillStyle = '#EAD6B2'; x.fill(); x.globalCompositeOperation = 'destination-out'; path(x, L, t.to); x.fill(); x.restore();
  }
  return { el, pic, tear: quiet => ready ? cut(quiet) : wait.push(() => cut(true)), get torn() { return n; },
    open(quiet) { if (bare) return; bare = true; el.classList.add('open'); if (quiet || still) { cv.remove(); str.remove(); return; } gsap.to(str, { y: 70, rotation: 7, scale: 1.05, opacity: 0, duration: .7, ease: 'power2.in', onComplete: () => str.remove() }); setTimeout(() => fly(cv, [.5, -.2], 1.4), 260); } };
}

// kind: 'mine' from your own shelves, 'theirs' the same for everybody
function source(app, kind, d) {
  const A = app.A; if (kind === 'mine') {
    const st = D.load('mine', app.example, d, old => { const i = D.mine(A, d, old); return D.keyOf(A.songs[i].n, app.artistOf(i)); }); let i = D.findSong(A, st.k); if (i < 0) { i = D.mine(A, d); st.k = D.keyOf(A.songs[i].n, app.artistOf(i)); st.g = []; st.done = 0; } const S = A.songs[i], key = g => D.keyOf(A.songs[g].n, app.artistOf(g)), of = k => D.findSong(A, k);
    return { st, ex: app.example, t: S.n, a: app.artistOf(i), key, of, i, clues: D.myClues(A, i), marks: g => D.myMarks(A, g, i), right: k => k.split('\u0000')[1] === app.artistOf(i), same: g => D.sameSong(A.songs[g].n, app.artistOf(g), S.n, app.artistOf(i)), name: g => [A.songs[g].n, app.artistOf(g)],
      find(q) { const r = A.search(q, 7), ids = r.songs.filter(s => A.songs[s].c); r.artists.slice(0, 2).forEach(a => { let k = 0; for (let s = 0; s < A.songs.length && k < 5; s++) if (A.songs[s].a === a && A.songs[s].c > 1) { if (!ids.includes(s)) ids.push(s); k++; } }); return ids.slice(0, 7); },
      cover: () => app.catalog.want(i).then(u => u && size(u, 600)).catch(() => null), tone: app.catalog.css(i), clip: o => app.sound.clip(i, o) };
  }
  const i = D.theirs(d), X = SHARED[i], st = D.load('theirs', false, d, () => D.keyOf(X.t, X.a)), F = source.F ||= SHARED.map(s => [fold(s.t), fold(s.a)]); let hit; const look = () => hit ||= app.catalog.lookup(X.t, X.a).catch(() => null);
  return { st, t: X.t, a: X.a, key: g => D.keyOf(SHARED[g].t, SHARED[g].a), of: k => SHARED.findIndex(s => D.keyOf(s.t, s.a) === k), clues: D.theirClues(X), marks: g => D.theirMarks(SHARED[g], X), right: k => k.split('\u0000')[1] === X.a, same: g => g === i, name: g => [SHARED[g].t, SHARED[g].a], year: X.y,
    find(q) { const f = fold(q), a = [], b = [], c = []; F.forEach(([t, n], k) => { if (t.startsWith(f)) a.push(k); else if (n.startsWith(f)) b.push(k); else if (t.includes(f) || n.includes(f)) c.push(k); }); return [...a, ...b, ...c].slice(0, 7); },
    cover: () => look().then(r => r && r.u && size(r.u, 600)), tone: '#8d2f36', clip: o => look().then(r => app.sound.clipUrl(r && r.p, o)) };
}

export function parcel(app, kind, { ondone, compact } = {}) {
  const d = D.today(), s = source(app, kind, d), st = s.st, no = D.numberOf(d), W = wrapped(d * 7 + (kind === 'mine' ? 1 : 2)), dock = h('div.docket'), el = h('div.pcgame', { 'data-kind': kind }, h('div.pcside', W.el), dock); W.pic.style.background = s.tone; if (st.done) W.el.classList.add('open');
  s.cover().then(u => { if (!u) return; const im = new Image(); im.alt = ''; im.onload = () => W.pic.append(im); im.src = u; });
  const save = () => D.save(kind, s.ex, st), miss = () => st.g.length - (st.done === 1 ? 1 : 0);
  for (let i = 0; i < miss(); i++) W.tear(true); if (st.done) reveal(true); else ask();

  function rows() { return h('ol.gl', { 'aria-label': 'Guesses so far' }, st.g.map(k => { const g = s.of(k); if (g < 0) return null; const [t, a] = s.name(g), win = s.same(g); return h('li' + (win ? '.win' : ''), h('b', t), h('span.by', a), !win && h('div.mk', s.marks(g).map(m => h('span.m.' + m.s + (m.near ? '.near' : ''), h('small', m.l), h('i', m.v), h('em', m.s === 'yes' ? 'yes' : m.s === 'no' ? 'no' : (m.near ? 'just ' : '') + m.t[m.s === 'up' ? 0 : 1]))))); }).reverse()); }
  function clues() { return h('ul.clues', { 'aria-label': 'Clues' }, s.clues.slice(0, Math.min(s.clues.length, miss() + 1)).map((c, i, L) => { const o = typeof c === 'string' ? { l: c } : c; return h('li' + (i === L.length - 1 && i ? '.new' : ''), h('span', o.l), o.b && h('b.bl', { 'aria-label': o.b.replace(/_/g, ' blank ') }, o.b), o.ear && ear()); })); }
  function ear() { const b = btn('Hold it to your ear', () => { b.disabled = true; s.clip({ len: 6, fade: .05 }).then(r => { b.disabled = false; if (r === 'none') app.say('No clip for this one.'); }); }, 'tiny'); return b; }
  function ask() {
    const left = D.TRIES - st.g.length, inp = h('input', { type: 'text', placeholder: 'Song or artist', 'aria-label': 'Your guess: type a song or an artist', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'false' }), sg = h('div.sugs', { role: 'listbox' }); let on = 0;
    const list = () => { clear(sg); const q = inp.value.trim(); if (q.length < 2) return; on = 0; const L = s.find(q); L.forEach((g, k) => { const [t, a] = s.name(g); sg.append(h('button', { type: 'button', role: 'option', class: k ? '' : 'on', onclick: () => guess(g) }, h('b', t), h('span', a))); }); if (!L.length) sg.append(h('p.none', kind === 'mine' ? 'Nothing like that on your shelves.' : 'That one is not in the running.')); inp.setAttribute('aria-expanded', !!L.length); };
    inp.addEventListener('input', list); inp.addEventListener('keydown', e => { const l = [...sg.querySelectorAll('button')]; if (e.key === 'Enter' && l[on]) { e.preventDefault(); l[on].click(); } if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[on]?.classList.remove('on'); on = Math.max(0, Math.min(l.length - 1, on + (e.key === 'ArrowDown' ? 1 : -1))); l[on]?.classList.add('on'); } if (e.key === 'Escape' && sg.children.length) { e.stopPropagation(); clear(sg); } });
    put(clear(dock), tape(2)[0], h('div.dkh', h('b', `Parcel no. ${num(no)}`), h('span', left === D.TRIES ? 'Six guesses' : plural(left, 'guess', 'guesses') + ' left')), clues(), h('div.guess', inp, sg), rows()); ask.inp = inp;
  }
  function guess(g) {
    const k = s.key(g); if (st.g.includes(k)) { app.say('You have had that one already.'); return; } st.g.push(k); if (s.same(g)) st.done = 1; else if (st.g.length >= D.TRIES) st.done = 2; app.sound.stop(); save();
    if (st.done) { D.tallyUp(kind, s.ex, st); const r = D.stamp(d); app.sound.play(st.done === 1 ? 'ding' : 'rip'); W.open(); setTimeout(() => reveal(false), still ? 0 : 620); ondone && ondone(r, st); return; }
    app.sound.play('rip', { vol: .9 }); W.tear(); ask(); ask.inp.focus({ preventScroll: true });
  }
  function reveal(quiet) {
    W.open(quiet); if (kind === 'mine' && !W.el.querySelector('.disc')) W.el.prepend(disc(app, s.i)); const won = st.done === 1, n = st.g.length, A = app.A, T = D.tallyOf(kind, s.ex), mins = D.untilNext(), g = kind === 'mine' ? s.i : A ? D.findSong(A, D.keyOf(s.t, s.a)) : -1, G = g >= 0 && A.songs[g];
    const text = `The Listening Archive, parcel no. ${no}${kind === 'mine' ? ' (from my own shelves)' : ''}\n${D.squares(st, s.right)}\n${won ? `Unwrapped in ${n}` : 'It beat me'}`, max = Math.max(1, ...T.in);
    const play = btn('Play it', () => kind === 'mine' ? app.select('song', s.i, { play: true }) : app.sound.playing ? app.sound.stop() : s.clip({}).then(r => r === 'none' && app.say('No clip found for that one.')));
    put(clear(dock), tape(2)[0], h('div.dkh', h('b', `Parcel no. ${num(no)}`), h('span', won ? `Unwrapped in ${n}` : 'Not this time')), h('div.dkr', { role: 'status' }, h('h3', s.t), h('p', s.a + (s.year ? `, ${s.year}` : ''))),
      G ? h('p.dkt', kind === 'mine' ? `You have played it ${plural(G.c, 'time')}, first on ` : `On your own shelves too: ${plural(G.c, 'play')}, first on `, h('button', { type: 'button', onclick: () => app.day(A.dayAt(A.playsOf('song', g)[0])) }, fmtDay(Math.floor(G.f / 86400))), '.') : kind === 'theirs' && A && !app.example ? h('p.dkt', 'You have never played this one. Maybe today.') : null,
      h('p.sqs', { 'aria-label': `${n} ${n === 1 ? 'guess' : 'guesses'}` }, D.squares(st, s.right)), h('div.btns', btn(kind === 'mine' ? 'Share how you did' : 'Send it to a friend', () => share(app, text, SITE + (kind === 'mine' ? '' : '#parcel'))), play), !compact && T.n > 1 && h('div.dist', { role: 'img', 'aria-label': `Opened ${T.won} of ${T.n}` }, h('span', `You have opened ${T.won} of ${T.n}`), T.in.map((v, i) => h('i', { style: { '--v': v / max }, class: won && i === n - 1 ? 'me' : '' }, h('em', i + 1)))), rows(), h('p.small', `The next one is in at midnight, in ${mins >= 60 ? plural(Math.floor(mins / 60), 'hour') : plural(mins, 'minute')}.`));
    if (!quiet) { const b = dock.querySelector('.btn'); b && b.focus({ preventScroll: true }); if (won && !still) gsap.from(W.pic, { scale: .94, duration: .6, ease: 'back.out(2)' }); }
  }
  return { el, get done() { return st.done; }, st };
}

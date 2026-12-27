import gsap from 'gsap';
import { h, btn, cover, clear, svg } from '../ui/dom.js';
import { num, fmtDay, plural, ymd, monthName, DAY } from '../data/archive.js';
import { hud, saveBest, bestOf, shuffle, finish } from './shared.js';
import { price, still } from '../shop/bits.js';
// Your whole history pressed on to one record: the first day at the outer edge, today at the label
const R0 = 292, R1 = 118, TURN = 5;
export const needle = {
  id: 'needle', name: 'Drop the needle', unit: ' points', c: ['#2857B8', '#FFEBDD'], blurb: 'When did you first play this? Put the needle down on the right part of your record.',
  play(app) {
    const A = app.A, H = hud(app, 'Drop the needle'), box = h('div.gbox'), ROUNDS = 5, edge = A.day0 + Math.min(200, A.nDays * .12), pool = shuffle(A.songs.map((s, i) => i).filter(i => A.songs[i].c >= Math.min(18, A.songs[Math.min(10, A.songs.length - 1)].c) && A.songs[i].f / DAY > edge).slice(0, 260)); let n = 0, score = 0, song, day, locked = true;
    const say = () => H.set(h('span', h('b', num(score)), ' points'), h('span', `Round ${Math.min(n, ROUNDS)} of ${ROUNDS}`));
    // the record: every week is a stretch of groove, louder weeks stand out wider
    const rad = d => R0 - (R0 - R1) * (d - A.day0) / A.nDays, g = svg('svg', { viewBox: '-330 -330 660 660', class: 'rec', role: 'img', 'aria-label': `Your history as a record. The edge is ${A.y0}, the middle is ${A.y1}.` }), base = svg('g', {}), wk = [], ringG = svg('circle', { r: R0, class: 'gss' }), ringT = svg('circle', { r: R0, class: 'truth' }), ndl = svg('g', { class: 'ndl' }, svg('path', { d: 'M0 0 L10 -26 L40 -300 L58 -300 L30 -22 Z', class: 'arm' }), svg('rect', { x: -7, y: -30, width: 24, height: 38, rx: 4, class: 'hd2' }), svg('circle', { r: 5, class: 'tip' }));
    base.append(svg('circle', { r: 318, fill: '#121013' })); { const W = Math.ceil(A.nDays / 7); let mx = 1; for (let w = 0; w < W; w++) { let c = 0; for (let d = w * 7; d < Math.min(A.nDays, w * 7 + 7); d++) c += A.dayCount[d]; wk.push(c); mx = Math.max(mx, c); } const step = (R0 - R1) / W; wk.forEach((c, w) => base.append(svg('circle', { r: (R0 - (w + .5) * step).toFixed(2), fill: 'none', stroke: `hsl(30 ${8 + 30 * c / mx}% ${12 + 34 * Math.sqrt(c / mx)}%)`, 'stroke-width': Math.max(.45, step * .72).toFixed(2) }))); }
    for (let y = A.y0 + 1; y <= A.y1; y++) { const r = rad(Date.UTC(y, 0, 1) / 864e5); if (r < R0 - 4 && r > R1 + 4) base.append(svg('circle', { r: r.toFixed(1), fill: 'none', stroke: '#0008', 'stroke-width': 1.6 })); }
    const lab = h('div.nlab'), wrap = h('div.recw', h('div.recs', g, h('i.sheen'), lab)); g.append(base, ringG, ringT, ndl); 
    const show = q => { day = Math.max(A.day0, Math.min(A.day1, q)); rng.value = day; const [y, m] = ymd(day); out.textContent = `${monthName(m)} ${y}`; rng.setAttribute('aria-valuetext', out.textContent); const r = rad(day); ringG.setAttribute('r', r); ndl.setAttribute('transform', `translate(${r * .766} ${-r * .643}) rotate(14)`); }, out = h('div.when', { 'aria-live': 'polite' }), rng = h('input.rng', { type: 'range', min: A.day0, max: A.day1, 'aria-label': 'Your guess', oninput: () => { show(+rng.value); app.sound.tick(.3); } });
    const at = e => { if (locked) return; const b = g.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 660 - 330, y = (e.clientY - b.top) / b.height * 660 - 330, r = Math.hypot(x, y); show(Math.round(A.day0 + (R0 - Math.max(R1, Math.min(R0, r))) / (R0 - R1) * A.nDays)); app.sound.tick(.3); }; let down = false; g.addEventListener('pointerdown', e => { down = true; try { g.setPointerCapture(e.pointerId); } catch { /* a click made by a script */ } at(e); }); g.addEventListener('pointermove', e => down && at(e)); g.addEventListener('pointerup', () => { down = false; });
    const el = h('section.play', H.el, h('div.gbox.two.nd', wrap, box));
    function round() {
      if (n >= ROUNDS || !pool.length) return over(); n++; song = pool.pop(); locked = false; say(); const S = A.songs[song]; ringT.setAttribute('class', 'truth'); ndl.classList.remove('down'); wrap.classList.add('on'); lab.replaceChildren(cover(app, song, 300));
      clear(box).append(h('div.gcard', h('p.ask', `When did you first play ${S.n}?`), h('p.lead', `By ${A.artists[S.a].n}. The outer edge is ${A.y0}, the label is ${A.y1}. Press the record, or use the slider.`), out, rng, h('div.btns', btn('Drop it here', drop), btn('Hear it', () => app.listen(song), 'line')))); show(Math.round(A.day0 + A.nDays / 2)); if (app.sound.on) app.sound.clip(song, { len: 12 }).catch(() => {});
    }
    function drop() {
      if (locked) return; locked = true; const f = Math.floor(A.songs[song].f / DAY), off = Math.abs(f - day), pts = Math.round(1000 * Math.exp(-off / Math.max(60, A.nDays * .075))); score += pts; say(); ndl.classList.add('down'); app.sound.play('drop'); const r = rad(f), r0 = rad(day); if (still) ringT.setAttribute('r', r); else { const o = { r: r0 }; gsap.to(o, { r, duration: .9, delay: .25, ease: 'power2.inOut', onUpdate: () => ringT.setAttribute('r', o.r) }); } ringT.setAttribute('class', 'truth on'); if (app.sound.on) app.sound.clip(song).catch(() => {}); if (pts > 700) setTimeout(() => app.sound.play('ding'), 700);
      const t = off === 0 ? 'The exact day.' : off < 45 ? `Only ${plural(off, 'day')} out.` : off < 700 ? `${plural(Math.round(off / 30.4), 'month')} out.` : `${(off / 365.25).toFixed(1)} years out.`;
      clear(box).append(h('div.gcard', price('+' + num(pts), 'points'), h('p.ask', { role: 'status' }, t), h('p.lead', `You first played ${A.songs[song].n} on ${fmtDay(f, { wd: true })}. The gold ring is where it belonged.`), h('div.btns', btn(n >= ROUNDS ? 'See how you did' : 'Next song', () => { app.sound.stop(); round(); })))); box.querySelector('.btn').focus({ preventScroll: true });
    }
    function over() { const best = saveBest(app, 'needle', score); finish(app, box, { best, title: `${num(score)} out of 5,000`, lines: [best ? 'Your best yet.' : `Your best is ${num(bestOf(app, 'needle'))}.`], again: () => { n = 0; score = 0; round(); }, text: `I scored ${num(score)} out of 5,000 guessing when I first heard my own songs, in the Listening Archive.` }); }
    return { el, enter: round, leave() { locked = true; }, tick(dt) { if (!still && wrap.classList.contains('on')) { spin = (spin + dt * (ndl.classList.contains('down') ? 200 : 0)) % 360; lab.style.transform = `rotate(${spin}deg)`; } } };
  }
}; let spin = 0;

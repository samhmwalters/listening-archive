import { h, btn, cover, clear, icon } from '../ui/dom.js';
import { num, fmtDay, DAY } from '../data/archive.js';
import { hud, saveBest, bestOf, shuffle, finish } from './shared.js';
export const order = {
  id: 'order', name: 'In that order', unit: ' points', c: ['#2C7F52', '#FDF3D0'], blurb: 'Five songs. Which came into your life first? Put them in line.',
  play(app) {
    const A = app.A, H = hud(app, 'In that order'), box = h('div.gbox'), el = h('section.play', H.el, box), ROUNDS = 3; let n = 0, score = 0, cards = [], done = false; const used = new Set(), pool = A.songs.map((s, i) => i).filter(i => A.songs[i].c >= Math.min(15, A.songs[10].c)).slice(0, 320);
    const say = () => H.set(h('span', h('b', num(score)), 'points'), h('span', `Round ${Math.min(n, ROUNDS)} of ${ROUNDS}`));
    const deal = () => { const gap = Math.max(25, A.nDays * [.1, .055, .03][n - 1]), out = []; for (const i of shuffle(pool)) { if (used.has(i) || out.some(j => Math.abs(A.songs[i].f - A.songs[j].f) < gap * DAY || A.songs[i].a === A.songs[j].a)) continue; out.push(i); if (out.length === 5) break; } out.forEach(i => used.add(i)); return out; };
    function round() {
      if (n >= ROUNDS) return over(); n++; done = false; say(); cards = deal(); if (cards.length < 3) { clear(box).append(h('div.gcard', h('p.lead', 'There are not enough different songs in here for this one.'))); return; } draw();
    }
    const move = (i, to) => { if (done || to < 0 || to >= cards.length) return; const [c] = cards.splice(i, 1); cards.splice(to, 0, c); app.sound.play('slide', { vol: .7 }); draw(to); };
    function draw(focus) {
      const row = h('div.order'); cards.forEach((s, i) => { const c = h('div.ocard', { role: 'group', 'aria-label': `${i + 1}: ${A.songs[s].n}` }, cover(app, s, 300), h('div.ot', h('b', A.songs[s].n), h('span', A.artists[A.songs[s].a].n)), h('div.ob', h('button.sq', { type: 'button', 'aria-label': 'Earlier', onclick: () => move(i, i - 1) }, icon('left')), h('button.sq', { type: 'button', 'aria-label': 'Later', onclick: () => move(i, i + 1) }, icon('right')), h('button.sq', { type: 'button', 'aria-label': 'Hear ' + A.songs[s].n, onclick: () => app.listen(s, { len: 8 }) }, icon('play')))); drag(c, i, row); row.append(c); });
      clear(box).append(h('div.gask', h('p.ask', app.wide ? 'Earliest on the left, latest on the right' : 'Earliest at the top, latest at the bottom'), h('p', 'Restock the shelf in the order you first played these.')), row, h('div.btns.mid.go1', btn('That is the order', check))); if (focus !== undefined) row.children[focus].querySelectorAll('button')[0].focus({ preventScroll: true });
    }
    function drag(c, i, row) { c.addEventListener('pointerdown', e => { if (done || e.target.closest('button')) return; c.setPointerCapture(e.pointerId); const x0 = e.clientX, y0 = e.clientY; c.classList.add('held'); const mv = m => { c.style.transform = `translate(${m.clientX - x0}px,${m.clientY - y0}px)`; }, up = m => { c.removeEventListener('pointermove', mv); c.classList.remove('held'); c.style.transform = ''; let to = i, bd = 1e9; [...row.children].forEach((k, j) => { const r = k.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - m.clientX, r.top + r.height / 2 - m.clientY); if (d < bd) { bd = d; to = j; } }); if (to !== i) move(i, to); }; c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up, { once: true }); c.addEventListener('pointercancel', up, { once: true }); }); }
    function check() {
      if (done) return; done = true; const right = [...cards].sort((a, b) => A.songs[a].f - A.songs[b].f); let ok = 0; const row = box.querySelector('.order'); cards.forEach((s, i) => { const g = right[i] === s; ok += g; const c = row.children[i]; c.classList.add(g ? 'ok' : 'bad'); c.lastChild.replaceWith(h('span.ov', h('b', g ? 'Right. ' : `Goes ${['first', 'second', 'third', 'fourth', 'fifth'][right.indexOf(s)]}. `), fmtDay(Math.floor(A.songs[s].f / DAY), { short: true }))); setTimeout(() => g ? app.sound.play('place') : app.sound.thud(.3), i * 160); });
      const pts = ok * 20 + (ok === cards.length ? 50 : 0); score += pts; say(); if (ok === cards.length) app.sound.play('ding'); box.querySelector('.ask').textContent = ok === cards.length ? 'All five. Perfect.' : `${ok} in the right place`; box.querySelector('.go1 .btn')?.replaceWith(btn(n >= ROUNDS ? 'See how you did' : 'Next five', round)); [...box.querySelectorAll('.btn')].pop().focus({ preventScroll: true });
    }
    function over() { const best = saveBest(app, 'order', score); finish(app, box, { best, title: `${num(score)} out of 450`, lines: [best ? 'Your best yet.' : `Your best is ${num(bestOf(app, 'order'))}.`], again: () => { n = 0; score = 0; round(); }, text: `I scored ${score} out of 450 putting my own songs in the order I found them, in the Listening Archive.` }); }
    return { el, enter: round, leave() {} };
  }
};

import { h, btn } from '../ui/dom.js';
import { num } from '../data/archive.js';
import { bestOf } from './shared.js';
import { higher } from './higher.js';
import { nameIt } from './nameit.js';
import { needle } from './needle.js';
import { order } from './order.js';
import { challenge } from './challenge.js';
import { Scene, sign } from '../shop/scene.js';
import { arrive, head, section, still, tilt } from '../shop/bits.js';

export const GAMES = [higher, nameIt, needle, order, challenge];
export const games = {
  id: 'games', label: 'Games',
  build(app, [id]) {
    const g = GAMES.find(x => x.id === id); app.deselect();
    if (g) { const p = g.play(app); p.el.dataset.game = g.id; return { el: p.el, bare: true, enter: p.enter, leave() { p.leave && p.leave(); app.sound.stop(); }, tick: p.tick, key: p.key }; }
    // the television in the back room runs the adverts
    const adv = h('div.glass'); let k = -1, t = 0; const next = () => { k = (k + 1) % GAMES.length; const x = GAMES[k]; adv.style.setProperty('--c', x.c[0]); adv.style.setProperty('--k', x.c[1]); adv.replaceChildren(h('div.adv', h('b', x.name), h('span', 'Press to play'))); }; next();
    const sc = new Scene(app, 'games', sc => { sign(sc, { over: 'The back room', main: 'Games', under: 'How well do you know your own music?' }); sc.put('tv', h('div.tube', adv, h('i.scan')), { w: 640, h: 484, over: true }); sc.hot('tv', 'Play the game on the television', () => app.go('games', GAMES[k].id), { title: '' }); }, { label: 'The back room' });
    const boxes = h('div.vhs', GAMES.map((x, i) => { const b = bestOf(app, x.id); return h('button.vh', { type: 'button', style: { '--c': x.c[0], '--k': x.c[1], '--r': tilt(x.id, 2) + 'deg' }, onclick: () => app.go('games', x.id), onpointerenter: () => app.sound.play('tape', { vol: .4 }) }, h('span.vt', h('i', String(i + 1)), h('h2', x.name)), h('p', x.blurb), h('small', b ? `Your best: ${num(b)}${x.unit || ''}` : 'Not played yet')); })); arrive(boxes, 'slide', { items: '.vh', stagger: .09 });
    return { el: h('div', h('section.hero', sc.el), section('paper', 'pick', head('Pick a tape'), boxes)), tick(dt) { if (still) return; t += dt; if (t > 2.6) { t = 0; next(); } }, leave() { sc.gone(); } };
  }
};

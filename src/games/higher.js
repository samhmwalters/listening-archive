import { h, btn, cover, clear } from '../ui/dom.js';
import { num, plural } from '../data/archive.js';
import { hud, bestOf, saveBest, pick, pile, share, SITE } from './shared.js';
import { price } from '../shop/bits.js';
// The original game, its four levels kept. The answer is a pile of records being stacked, one play at a time.
export const LEVELS = [{ upto: 4, lo: 1.35, hi: 2.2, name: 'Warm-up' }, { upto: 9, lo: 1.2, hi: 1.5, name: 'Closer' }, { upto: 14, lo: 1.12, hi: 1.3, name: 'Tight' }, { upto: Infinity, lo: 1.05, hi: 1.18, name: 'Coin-flip' }];
export const levelOf = s => LEVELS.find(l => s <= l.upto);
export const poolOf = A => A.songs.map((s, i) => i).filter(i => A.songs[i].c >= 8).slice(0, 500);
// a partner whose count is near enough to be hard and far enough to be fair
export function partner(A, pool, a, used, L) { const c = A.songs[a].c, ok = (l, hi) => pool.filter(i => i !== a && !used.has(i) && A.songs[i].a !== A.songs[a].a && A.songs[i].c !== c && (r => r >= l && r <= hi)(Math.max(A.songs[i].c, c) / Math.min(A.songs[i].c, c))); let l = ok(L.lo, L.hi); if (!l.length) l = ok(L.lo, L.hi * 1.6); if (!l.length) l = pool.filter(i => i !== a && A.songs[i].c !== c && !used.has(i)); if (!l.length) { used.clear(); l = pool.filter(i => i !== a && A.songs[i].c !== c); } const up = l.filter(i => A.songs[i].c > c), dn = l.filter(i => A.songs[i].c < c); return pick(up.length && dn.length ? (Math.random() < .5 ? up : dn) : l); }

export const higher = {
  id: 'higher', name: 'Higher or lower', unit: ' in a row', c: ['#D6361F', '#FFF1D6'], blurb: 'Which of two songs have you played more? The gaps close as you go.',
  play(app) {
    const A = app.A, pool = poolOf(A), H = hud(app, 'Higher or lower'), used = new Set(), box = h('div.gbox'), el = h('section.play', H.el, box); let a, b, score = 0, busy = true, best = bestOf(app, 'higher'), alive = true;
    if (pool.length < 12) { box.append(h('div.gcard', h('p.lead', 'This needs a dozen songs with at least eight plays each. Come back when there is more in here.'))); return { el }; }
    const side = (s, n) => { const p = pile(34, i => `color-mix(in oklab, ${app.catalog.css(s)} ${[100, 72, 88, 55, 80][i * 3 % 5]}%, ${i % 3 ? '#1a1412' : '#fff'})`); const e = h('div.side2', h('div.gstack', p, h('div.gs', cover(app, s, 300), n)), h('div.gn', h('b', A.songs[s].n), h('span', A.artists[A.songs[s].a].n))); e.pile = p; return e; };
    const say = () => H.set(h('span', h('b', num(score)), ' in a row'), h('span', `${levelOf(score).name}. Best ${num(best)}`));
    function round(first) {
      if (first) { a = pick(pool); used.clear(); score = 0; } used.add(a); b = partner(A, pool, a, used, levelOf(score)); used.add(b); say(); clear(box); busy = false; const nb = price('?', 'plays'), na = price(num(A.songs[a].c), 'plays'), sa = side(a, na), sb = side(b, nb), hi = Math.max(A.songs[a].c, A.songs[b].c); sb.classList.add('new');
      box.append(h('div.vs', sa, sb), h('div.gask', h('p.ask', `Have you played ${A.songs[b].n} more, or less?`), h('div.btns.mid', btn('More', () => answer(true)), btn('Less', () => answer(false), 'line')))); requestAnimationFrame(() => { sa.pile.to(A.songs[a].c / hi * .9); sb.pile.to(0); }); app.catalog.clip(b).catch(() => {}); app.sound.play('slide'); if (!first) box.querySelector('.btn').focus({ preventScroll: true });
      function answer(more) {
        if (busy) return; busy = true; const n = A.songs[b].c, ok = more === n > A.songs[a].c; box.querySelectorAll('.btn').forEach(x => { x.disabled = true; }); const t0 = performance.now(), D = app.reduced ? 10 : 1500; let lk = 0, num0 = nb.querySelector('b');
        const f = t => { if (!alive) return; const k = Math.min(1, (t - t0) / D), v = Math.round(n * (1 - Math.pow(1 - k, 2.2))); num0.textContent = num(v); sb.pile.to(v / hi * .9); if (Math.floor(k * 14) !== lk) { lk = Math.floor(k * 14); app.sound.play('place', { vol: .3, rate: .9 + lk * .04 }); } k < 1 ? requestAnimationFrame(f) : verdict(); }; requestAnimationFrame(f);
        function verdict() {
          if (app.sound.on) app.sound.clip(b, { len: 6, vol: .6 }).catch(() => {});
          if (ok) { score++; sb.classList.add('ok'); app.sound.play('ding', { vol: .5 }); if (score > best) { best = score; saveBest(app, 'higher', score); } say(); setTimeout(() => { if (alive) { a = b; round(); } }, app.reduced ? 1200 : 1700); return; }
          sb.classList.add('no'); app.sound.thud(.6); const lv = score, good = saveBest(app, 'higher', score) || (score > 0 && score === best); box.lastChild.replaceWith(h('div.gask', h('p.ask', lv ? `${num(lv)} in a row${good ? ', your best yet' : ''}` : 'Not that time'), h('div.btns.mid', btn('Go again', () => { app.sound.stop(); round(true); }), btn('Share it', () => share(app, `I got ${lv} in a row guessing which songs I have played most, in my own Listening Archive.`, SITE), 'line')))); box.querySelector('.btn').focus({ preventScroll: true });
        }
      }
    }
    return { el, enter() { round(true); }, leave() { alive = false; }, key(e) { if (busy) return; const [m, l] = box.querySelectorAll('.gask .btn'); if (e.key === 'ArrowUp') { e.preventDefault(); m && m.click(); } if (e.key === 'ArrowDown') { e.preventDefault(); l && l.click(); } } };
  }
};

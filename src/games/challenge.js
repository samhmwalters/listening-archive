import { h, btn, clear } from '../ui/dom.js';
import { num } from '../data/archive.js';
import { deflateSync, inflateSync, strToU8, strFromU8 } from 'fflate';
import { hud, share, pick, pile, SITE } from './shared.js';
import { poolOf, partner, LEVELS } from './higher.js';
import { price, sticker, tape } from '../shop/bits.js';
import { size } from '../net/catalog.js';
// Ten questions about your listening, packed into the link itself. Nothing is stored anywhere.
const enc = o => btoa(String.fromCharCode(...deflateSync(strToU8(JSON.stringify(o)), { level: 9 }))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const dec = s => { try { const o = JSON.parse(strFromU8(inflateSync(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))); if (!Array.isArray(o.q) || !o.q.length || o.q.length > 20) return null; const t = v => String(v ?? '').slice(0, 120); return { n: t(o.n).slice(0, 40), q: o.q.map(x => [t(x[0]), t(x[1]), Math.max(0, x[2] | 0), t(x[3]), t(x[4]), Math.max(0, x[5] | 0)]) }; } catch { return null; } };
export const make = (A, name) => { const pool = poolOf(A), used = new Set(), q = []; for (let i = 0; i < 10; i++) { const L = LEVELS[i < 3 ? 0 : i < 6 ? 1 : i < 8 ? 2 : 3]; let a = pick(pool.filter(x => !used.has(x))); used.add(a); const b = partner(A, pool, a, used, L); used.add(b); const S = A.songs, p = x => [S[x].n, A.artists[S[x].a].n, S[x].c]; q.push([...p(a), ...p(b)]); } return { n: name, q }; };
export const linkFor = c => (/^https?:/.test(location.protocol) && !/^(localhost|127\.|\[?::1)/.test(location.hostname) ? location.origin + location.pathname : SITE) + '#c=' + enc(c);

export const challenge = {
  id: 'challenge', name: 'Challenge a friend', c: ['#F1E4C6', '#A32413'], blurb: 'Ten questions about your listening, in a link. They need no archive of their own.',
  play(app) {
    const A = app.A, H = hud(app, 'Challenge a friend'), name = h('input', { type: 'text', maxLength: 40, placeholder: 'Your name', 'aria-label': 'Your name, as they will see it', autocomplete: 'off' }), box = h('div.gbox.mid'), el = h('section.play', H.el, box); let c = null;
    if (poolOf(A).length < 24) { box.append(h('div.gcard', h('p.lead', 'This needs a couple of dozen songs with at least eight plays each.'))); return { el }; }
    const fresh = () => { c = make(A, ''); }; fresh();
    const go = () => { c.n = name.value.trim(); return linkFor(c); };
    box.append(h('div.gcard.wide', tape(2), h('h1', 'Who knows you best?'), h('p.lead', 'Your friend sees two songs at a time and guesses which you have played more. The link holds twenty song names and how often you played them, and the name you type here. Nothing else, and nothing is stored online.'), h('div.guess', name), h('div.btns', btn('Copy the link', () => share(app, `${name.value.trim() || 'I'} ${name.value.trim() ? 'wants' : 'want'} to know how well you know my music. Ten questions:`, go())), btn('Try it yourself', () => playChallenge(app, { ...c, n: name.value.trim() }, true), 'line'), btn('Different songs', () => { fresh(); app.say('Ten new questions'); app.sound.play('shuffle'); }, 'line'))));
    return { el };
  }
};

// what the friend sees
export function playChallenge(app, c, mine) {
  const who = c.n || 'your friend', H = h('div.hud'), box = h('div.gbox'), el = h('section.play', { 'data-game': 'challenge' }, H, box); let i = 0, right = 0; app.sound.stop(); app.challenged = !mine;
  if (mine) { app.page.leave && app.page.leave(); app.page.leave = null; app.body.replaceChildren(el); } else { app.main.replaceChildren(h('header.top.solo', h('span.mark', 'The Listening Archive')), h('main.page', el)); document.documentElement.dataset.tab = 'games'; }
  const art = (t, a) => { const s = h('span.cover', { style: { background: '#8d2f36' }, 'aria-hidden': 'true' }); app.catalog.lookup(t, a).then(r => { if (r && r.u) s.append(Object.assign(new Image(), { src: size(r.u, 300), alt: '' })); }).catch(() => {}); return s; };
  const say = () => clear(H).append(h('b', `How well do you know ${who}?`), h('span.rd', `Question ${Math.min(i + 1, c.q.length)} of ${c.q.length}`), h('span.sc', h('b', num(right)), ' right'));
  function ask() {
    say(); const [an, aa, ac, bn, ba, bc] = c.q[i], hi = Math.max(ac, bc, 1), side = (t, a, n, k) => { const v = price('?', 'plays'), p = pile(34, q => `hsl(${(q * 53 + k * 90) % 360} 42% 44%)`), b = h('button.side2', { type: 'button', 'aria-label': `${t} by ${a}`, onclick: () => pickOne(k) }, h('div.gstack', p, h('div.gs', art(t, a), v)), h('div.gn', h('b', t), h('span', a))); b.show = () => { v.querySelector('b').textContent = num(n); p.to(n / hi * .9); }; return b; }, A = side(an, aa, ac, 0), B = side(bn, ba, bc, 1), foot = h('div.gask', h('p.ask', `Which has ${who} played more?`)); let open = true;
    clear(box).append(h('div.vs', A, B), foot); app.sound.play('slide');
    function pickOne(k) { if (!open) return; open = false; A.show(); B.show(); const ok = (k === 0) === (ac > bc), S = [A, B]; S[k].classList.add(ok ? 'ok' : 'no'); S.forEach(b => { b.disabled = true; }); if (ok) { right++; app.sound.play('ding'); } else app.sound.thud(.5); say(); i++; clear(foot).append(h('p.ask', { role: 'status' }, ok ? 'Right' : 'No, the other one'), h('div.btns.mid', btn(i < c.q.length ? 'Next' : 'See how you did', () => i < c.q.length ? ask() : over()))); foot.querySelector('.btn').focus({ preventScroll: true }); }
  }
  function over() { clear(H).append(h('b', 'Challenge a friend')); const t = right >= 9 ? 'You might be the same person.' : right >= 7 ? 'You have clearly been in the car together.' : right >= 5 ? 'Better than a coin, just.' : 'You need to talk more.'; box.className = 'gbox mid'; clear(box).append(h('div.gcard.wide', tape(2), sticker([String(right), 'out of ' + c.q.length], { size: 170 }), h('h2', `${right} out of ${c.q.length}`), h('p.lead', t), h('div.btns', btn('Tell them', () => share(app, `I got ${right} out of ${c.q.length} on how well I know ${c.n ? c.n + '’s' : 'your'} music.`, SITE)), mine ? btn('All games', () => app.go('games'), 'line') : btn('Make your own archive', () => { history.replaceState(null, '', location.pathname); app.challenged = false; app.home(); }, 'line')))); }
  if (!mine) { clear(H).append(h('b', 'Challenge a friend')); box.className = 'gbox mid'; clear(box).append(h('div.gcard.wide', tape(2), h('h1', c.n ? `How well do you know ${c.n}?` : 'How well do you know your friend?'), h('p.lead', `${c.n || 'Your friend'} has their whole listening history here. Ten pairs of songs: say which they have played more.`), h('div.btns', btn('Start, with sound', () => { app.sound.toggle(true); box.className = 'gbox'; ask(); }), btn('Start quietly', () => { box.className = 'gbox'; ask(); }, 'line')))); } else ask();
}

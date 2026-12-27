import { h, btn, cover, clear, icon } from '../ui/dom.js';
import { num, fold, plural } from '../data/archive.js';
import { disc } from '../shop/bits.js';
import { hud, saveBest, bestOf, shuffle, finish } from './shared.js';
const STEPS = [1, 2, 4, 8, 16];
export const nameIt = {
  id: 'name', name: 'Name it', unit: ' points', c: ['#EDB03A', '#3A1D10'], blurb: 'One second of a song you know. Then two, then four. Six songs, all yours.',
  play(app) {
    const A = app.A, H = hud(app, 'Name it'), box = h('div.gbox.two'), booth = h('div.booth', { 'aria-hidden': 'true' }), el = h('section.play', H.el, h('div.gbox.two.bt', booth, box)), pool = shuffle(A.songs.map((s, i) => i).filter(i => A.songs[i].c >= Math.min(20, A.songs[5].c)).slice(0, 220)); let n = 0, score = 0, alive = true, song = -1, tries = 0; const ROUNDS = 6;
    const say = () => H.set(h('span', h('b', num(score)), 'points'), h('span', `Song ${Math.min(n, ROUNDS)} of ${ROUNDS}`));
    const same = (a, b) => a === b || (A.songs[a].a === A.songs[b].a && fold(A.songs[a].n).replace(/[^a-z0-9]+.*(remaster|version|edit|mix|live).*$/, '') === fold(A.songs[b].n).replace(/[^a-z0-9]+.*(remaster|version|edit|mix|live).*$/, ''));
    async function round() {
      if (n >= ROUNDS) return over(); n++; tries = 0; say(); app.sound.stop(); booth.replaceChildren(disc(app, undefined, { text: '?', cls: 'turn' })); clear(box).append(h('div.gcard', h('p.lead', { role: 'status' }, 'Finding a song'))); let got = null;
      const ready = () => { for (let k = pool.length - 1; k >= 0; k--) { const f = app.catalog.info.get(pool[k]); if (f && f.p) return pool.splice(k, 1)[0]; } return pool.pop(); };
      while (alive && pool.length && !got) { song = ready(); got = await app.catalog.clip(song).catch(() => null); if (got && !got.p) got = null; } if (!alive) return; if (!got) { clear(box).append(h('div.gcard', h('p.lead', app.catalog.on ? 'No clips are coming through. Check your connection, or wait a minute and try again.' : 'Clips are switched off. Turn them on under “Your file, covers and credits”.'), h('div.btns', btn('All games', () => app.go('games'))))); return; }
      app.catalog.clip(pool[pool.length - 1] ?? 0).catch(() => {}); ask();
    }
    function ask() {
      const tr = h('div.tries', { role: 'img', 'aria-label': 'Guesses used' }, STEPS.map(() => h('i'))), inp = h('input', { type: 'text', placeholder: 'What is it?', 'aria-label': 'Your guess: song or artist', autocomplete: 'off', spellcheck: 'false' }), sg = h('div.sugs'), msg = h('p.msg', { role: 'status' }), lab = () => STEPS[tries] === 1 ? 'Play 1 second' : `Play ${STEPS[tries]} seconds`, pb = btn(lab(), () => hear()), hear = () => app.sound.clip(song, { len: STEPS[tries], fade: .02 }).then(r => { if (r === 'none') { msg.textContent = 'That clip would not play. Moving on.'; n--; setTimeout(round, 900); } });
      let sel = 0; const sugg = () => { clear(sg); const q = inp.value; if (q.trim().length < 2) return; const r = A.search(q, 6), ids = [...r.songs]; r.artists.slice(0, 2).forEach(a => { let k = 0; for (let i = 0; i < A.songs.length && k < 4; i++) if (A.songs[i].a === a && A.songs[i].c > 3) { if (!ids.includes(i)) ids.push(i); k++; } }); sel = 0; ids.slice(0, 7).forEach((i, k) => sg.append(h('button', { type: 'button', class: k ? '' : 'on', onclick: () => guess(i) }, `${A.songs[i].n}, ${A.artists[A.songs[i].a].n}`))); };
      inp.addEventListener('input', sugg); inp.addEventListener('keydown', e => { const l = [...sg.children]; if (e.key === 'Enter' && l[sel]) { e.preventDefault(); l[sel].click(); } if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[sel]?.classList.remove('on'); sel = Math.max(0, Math.min(l.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); l[sel]?.classList.add('on'); } });
      function wrong(t) { tr.children[tries].className = 'no'; tries++; if (tries >= STEPS.length) return reveal(false); msg.textContent = t; pb.textContent = lab(); inp.value = ''; clear(sg); app.sound.thud(.35); hear(); inp.focus({ preventScroll: true }); }
      function guess(i) { if (same(i, song)) { tr.children[tries].className = 'yes'; score += [100, 80, 60, 40, 20][tries]; reveal(true); } else wrong(A.songs[i].a === A.songs[song].a ? `Right artist, wrong song.` : `Not ${A.songs[i].n}.`); }
      clear(box).append(h('div.gcard', h('p.ask', 'What are you listening to?'), tr, h('div.btns', pb, btn('Skip a go', () => wrong('Here is a bit more.'), 'line')), h('div.guess', inp, sg), msg)); inp.focus({ preventScroll: true });
    }
    function reveal(ok) {
      say(); const S = A.songs[song]; ok ? app.sound.play('ding') : app.sound.thud(.5); app.listen(song); booth.replaceChildren(cover(app, song, 600), disc(app, song, { cls: 'turn out' })); clear(box).append(h('div.gcard',  h('p.ask', S.n), h('p.lead', `${A.artists[S.a].n}. ${ok ? `Got it in ${STEPS[tries]} ${STEPS[tries] === 1 ? 'second' : 'seconds'}, for ${[100, 80, 60, 40, 20][tries]} points.` : 'That one got away.'} You have played it ${plural(S.c, 'time')}.`), h('div.btns', btn(n >= ROUNDS ? 'See how you did' : 'Next song', () => round())))); box.querySelector('.btn').focus({ preventScroll: true });
    }
    function over() { app.sound.stop(); booth.replaceChildren(); const best = saveBest(app, 'name', score); finish(app, box, { best, title: `${num(score)} out of 600`, lines: [best ? 'Your best yet.' : `Your best is ${num(bestOf(app, 'name'))}.`], again: () => { n = 0; score = 0; round(); }, text: `I scored ${score} out of 600 naming songs from my own Listening Archive, starting from one second.` }); }
    return { el, enter: round, leave() { alive = false; } };
  }
};

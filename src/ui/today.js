import gsap from 'gsap';
import { h, btn, clear, cover } from './dom.js';
import { num, fmtDay, plural, ymd, monthName, isoWeekday } from '../data/archive.js';
import * as D from '../data/daily.js';
import { Scene, sign, face } from '../shop/scene.js';
import { arrive, head, note, pin, price, section, sleeve, still, tape, tilt } from '../shop/bits.js';
import { parcel } from './parcel.js';
import { restock } from './file.js';

// ten rings and a rubber stamp
export function stampCard(app, now) {
  const c = D.cardOf(), n = c.s.length, full = n >= D.STAMPS, el = h('div.loyal', h('div.lyh', h('b', 'The Listening Archive'), h('span', 'One stamp for every day you open a parcel. Ten stamps, one free record.')), h('div.rings', { role: 'img', 'aria-label': `${n} of ${D.STAMPS} stamps` }, Array.from({ length: D.STAMPS }, (_, i) => { const d = c.s[i], [, m, dd] = d === undefined ? [] : ymd(d); return h('span.ring' + (i === D.STAMPS - 1 ? '.free' : ''), h('em', i === D.STAMPS - 1 ? 'Free' : i + 1), d !== undefined && h('i.ink' + (now && i === n - 1 ? '.new' : ''), { style: { '--r': tilt('ink' + d, 16) + 'deg' } }, h('b', String(dd)), monthName(m, true))); })), h('p.lyf', { role: 'status' }, full ? 'That is a full card. Your free record is ready.' : n ? `${plural(D.STAMPS - n, 'more stamp', 'more stamps')} to go. Miss a day and nothing is lost.` : 'Nothing on it yet. Open a parcel to get your first stamp.', c.full > 0 && h('span', ` ${plural(c.full, 'card')} filled so far.`)));
  return el;
}

export const todayTab = {
  id: 'today', label: 'Today',
  build(app, [which]) {
    const A = app.A, d = D.today(), [, m, dd] = ymd(d), nm = s => app.nameOf(s), ar = s => app.artistOf(s), past = A.onThisDay(m, dd).filter(x => x.day !== d), no = D.numberOf(d), fav = D.forgotten(A, d), topOf = day => { const [a, b] = A.dayPlays(day), c = new Map(); for (let i = a; i < b; i++) c.set(A.song[i], (c.get(A.song[i]) || 0) + 1); return [...c].sort((x, y) => y[1] - x[1])[0]; };

    /* the counter */
    let cardBox; const setCard = () => { if (!cardBox) return; const c = D.cardOf(); clear(cardBox).append(h('b', 'Stamp card'), h('span.dots', Array.from({ length: D.STAMPS }, (_, i) => h('i' + (i < c.s.length ? '.on' : '')))), h('small', `${c.s.length} of ${D.STAMPS}`)); };
    const sc = new Scene(app, 'today', sc => {
      sign(sc, { over: fmtDay(d, { wd: true, year: false }), main: 'Today’s parcel', under: 'A new one every day, wrapped at midnight' }); sc.put('tag', h('div.tagt', h('small', 'No.'), h('b', num(no))), { w: 184, h: 104 }); cardBox = h('div.minic'); sc.put('card', cardBox, { w: 300, h: 182 }); setCard(); sc.hot('parcel', 'Unwrap today’s parcel', () => go('mine')); sc.hot('card', 'See your stamp card', () => app.scrollTo(s4));
      past.slice(0, 3).forEach((o, i) => { const t = topOf(o.day), k = ['top0', 'top1', 'near'][i]; face(sc, k, t[0], { sticker: price(String(ymd(o.day)[0])), label: `This day in ${ymd(o.day)[0]}: ${nm(t[0])} by ${ar(t[0])}`, onclick: () => app.scrollTo(s3) }); });
    }, { label: 'The counter this morning' });
    const s1 = h('section.hero', sc.el, h('div.till', h('div.card0', tape(2), h('p.say', h('b', 'Something came for you.'), ' One of your own records, in brown paper. Six guesses to work out which.'), h('div.btns', btn('Unwrap yours', () => go('mine')), btn('Everyone’s parcel', () => go('theirs'), 'line')))));

    /* the two parcels */
    const box = h('div.pcbox'), G = {}; let kind = 'mine'; const tabs = h('div.pctabs', { role: 'group', 'aria-label': 'Which parcel' }, [['mine', app.example ? 'From this listener’s shelves' : 'From your own shelves', 'Only you get this one'], ['theirs', 'Everyone’s parcel', 'The same for everybody today']].map(([k, t, s]) => h('button.pct', { type: 'button', 'data-k': k, onclick: () => { set(k); app.sound.play('paper'); } }, h('b', t), h('span', s))));
    const set = k => { kind = k; app.sound.stop(); G[k] ||= parcel(app, k, { ondone: r => { setCard(); fill(r.fresh); } }); box.replaceChildren(G[k].el); [...tabs.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); };
    const go = k => { set(k); app.scrollTo(s2); }, s2 = section('wood', 'parcel', head('What is in the paper?', 'Guess the song. Each wrong guess tears off some paper, gives you another clue and tells you how close you were.'), tabs, box);

    /* on this day */
    const s3 = section('paper', 'thisday', head(`On ${dd} ${monthName(m)}`, past.length ? `${plural(past.length, 'other year', 'other years')} you had music on this day, and what you played most.` : 'The shop has never been open on this day before.', { cls: 'on' }), past.length ? h('div.otdl', { style: { '--n': past.length <= 7 ? Math.max(4, past.length) : Math.ceil(past.length / 2) } }, past.map(o => { const [s, k] = topOf(o.day), y = ymd(o.day)[0]; return h('div.otdc', { style: { '--r': tilt('o' + y, 1.6) + 'deg' } }, h('button.otdy', { type: 'button', onclick: () => app.day(o.day), 'aria-label': `Open ${fmtDay(o.day)}` }, h('b', String(y)), h('span', fmtDay(o.day, { wd: true }).split(' ')[0]), h('small', plural(o.n, 'play'))), sleeve(app, s, { px: 300, badge: k > 1 ? price('×' + k) : null, onclick: () => app.select('song', s, { play: true }), label: `Play a clip of ${nm(s)} by ${ar(s)}` }), h('p', h('b', nm(s)), h('span', ar(s)))); })) : null); past.length && arrive(s3.querySelector('.otdl'), 'drop', { items: '.otdc', stagger: .07, vars: { transformOrigin: '50% 0' } });

    /* the stamp card, the free record, and the shop's pick */
    const card = h('div.lycol'), fill = fresh => { const c = D.cardOf(), done = c.s.length >= D.STAMPS; clear(card).append(stampCard(app, fresh)); if (done) { const s = D.forgotten(A, d, 1); if (s >= 0) card.append(h('div.freer', sleeve(app, s, { px: 300, label: `Your free record: ${nm(s)}` }), h('div', h('h3', 'Your free record'), h('p', h('b', nm(s)), ` by ${ar(s)}. You already own it, you have just forgotten: ${plural(A.songs[s].c, 'play')}, the last on ${fmtDay(Math.floor(A.songs[s].l / 86400), { short: true })}.`)))); } }; fill(false);
    const pick = fav >= 0 ? h('div.pickd', sleeve(app, fav, { px: 300, onclick: () => app.select('song', fav, { play: true }), label: `Play a clip of ${nm(fav)}` }), note({ opt: 1, pin: 'yellow' }, h('h3', 'Put back out today'), h('p', h('b', nm(fav)), ` by ${ar(fav)}. You played it ${plural(A.songs[fav].c, 'time')}, then not once since ${fmtDay(Math.floor(A.songs[fav].l / 86400), { short: true })}.`), h('div.btns', btn('Play a clip', () => app.select('song', fav, { play: true })), btn('Its whole history', () => app.open('song', fav, { play: false }), 'line')))) : null;
    const s4 = section('cork', 'card', h('div.split.even', h('div', head('Your stamp card'), card), pick && h('div', head('One you forgot'), pick)), !app.example && restock(app));

    set(which === 'everyone' ? 'theirs' : 'mine'); let sd = d; const wake = () => { if (!document.hidden && D.today() !== sd) app.visit('today'); }; document.addEventListener('visibilitychange', wake);
    return { el: h('div', s1, s2, s3, s4), at: which ? s2 : null, leave() { document.removeEventListener('visibilitychange', wake); app.sound.stop(); sc.gone(); } };
  }
};

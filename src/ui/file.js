// Your file: how to get it, how old it is, topping it up, and taking it with you.
import { h, btn, clear, icon } from './dom.js';
import { Archive, num, hours, fmtDay, plural } from '../data/archive.js';
import * as store from '../data/store.js';
import * as K from '../data/restock.js';
import { today } from '../data/daily.js';
import { sources } from '../data/live.js';
import { listensSince } from '../net/listens.js';
import { Scene, sign } from '../shop/scene.js';
import { arrive, head, note, pin, price, section, sleeve, sticker, tape, tilt } from '../shop/bits.js';
import { openCount, openAbout } from './count.js';
import { pick } from './landing.js';

const short = d => fmtDay(d, { short: true }), ago = n => n === 0 ? 'today' : n === 1 ? 'yesterday' : n < 60 ? `${n} days ago` : `${Math.round(n / 30.4)} months ago`;
export const saveFile = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
// a date for the calendar, made here
export function reminder(app, months = 3) { const d = new Date(); d.setMonth(d.getMonth() + months); const f = x => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}`, e = new Date(d); e.setDate(e.getDate() + 1); saveFile(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Listening Archive//EN', 'BEGIN:VEVENT', `UID:restock-${f(d)}@thelisteningarchive`, `DTSTAMP:${f(new Date())}T090000Z`, `DTSTART;VALUE=DATE:${f(d)}`, `DTEND;VALUE=DATE:${f(e)}`, 'SUMMARY:Restock my Listening Archive', `DESCRIPTION:Ask Spotify for a new Extended streaming history: ${K.SPOTIFY}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' }), 'restock-my-listening-archive.ics'); app.say('Open the file it saved to add it to your calendar.'); }

/* ---- the order slip: one at a time, because Spotify only takes one at a time ---- */
export function orderSlip(app, redo) {
  const o = K.orderOf(), el = h('div.oslip'); if (!o) { el.append(h('p', 'Asked for it already?'), btn('Yes, I asked today', () => { K.placeOrder(); app.sound.play('drawer'); redo(); }, 'line')); return el; }
  const t = today(), n = t - o.d; el.classList.add('on'); el.append(sticker(['On order', n ? `day ${n + 1}` : 'today'], { size: 118, c: '#17706C' }), h('div', h('h3', `Asked for on ${fmtDay(o.d, { year: false })}`), h('p', o.late ? 'That is over 30 days. Look for an email from Spotify, and in your junk folder too. If there is nothing, ask again.' : `It should be here by ${fmtDay(o.by, { year: false })}. Spotify will not take another order until this one is ready, so there is nothing to do but watch for the email.`), h('div.btns', btn('It’s here: open it', () => pick(app)), btn('Forget this order', () => { K.cancelOrder(); redo(); }, 'line')))); return el;
}

/* ---- how to get the file, drawn like the page it is on ---- */
export function guide(app) {
  const line = (on, name, text, tag) => h('div.of' + (on ? '.yes' : ''), h('i.obox', { 'aria-hidden': 'true' }, on && icon('check')), h('div', h('b', name), h('p', text)), h('span.otag', tag)), slip = h('div'), redo = () => clear(slip).append(orderSlip(app, redo)); redo();
  const pad = h('div.orderf', tape(2), h('div.ofh', h('b', 'Order form'), h('span', 'What Spotify will offer you, and what to tick')), line(false, 'Account data', 'The past year only, and no countries, devices or skips. Untick it.', 'Not this'), line(true, 'Extended streaming history', 'Every play since the day you joined. This is the only one you need.', 'Just this'), line(false, 'Technical log information', 'Fault reports from the app. There is no music in it.', 'Not this'), slip);
  const step = (i, t, ...b) => h('li.note', { style: { '--r': tilt(t, 1.5) + 'deg' } }, pin(['red', 'yellow', 'blue', 'red'][i]), h('h3', `${i + 1}. ${t}`), h('p', b));
  const steps = h('ol.steps.four', step(0, 'Ask Spotify', 'Open ', h('a', { href: K.SPOTIFY, target: '_blank', rel: 'noopener' }, 'your privacy page'), ', sign in and scroll to “Download your data”. Tick one box, the middle one, and press the request button.'), step(1, 'Confirm it', 'Spotify emails you to check it was you. Nothing starts until you press the button in that email.'), step(2, 'Wait a bit', 'They say up to 30 days. It is usually sooner. You can only have one order in at a time.'), step(3, 'Bring it here', 'The second email has the download. Do it soon, as the link runs out. Drop the zip anywhere on this page, without opening it first.'));
  arrive(steps, 'drop', { items: 'li', stagger: .12, vars: { transformOrigin: '50% 0' } }); return h('div.getf', pad, steps);
}

/* ---- the note about how fresh the stock is ---- */
export function restock(app, { plain } = {}) {
  const A = app.A, n = K.ageOf(A), o = K.orderOf(), old = n >= K.STALE; if (plain && !old && !o) return null;
  return h('div.restock' + (old ? '.old' : ''), sticker(old ? ['Been a', 'while?'] : [short(A.day1).split(' ').slice(0, 2).join(' '), 'stocked up to'], { size: 132, c: old ? '#E0402A' : '#C98A12' }), h('div', h('h3', o ? 'There is a new file on the way' : old ? 'Time to restock the shop' : 'Your shelves are up to date'), h('p', o ? `You asked Spotify on ${fmtDay(o.d, { year: false })}. ${o.late ? 'It should have come by now, so look for the email.' : `It should be here by ${fmtDay(o.by, { year: false })}.`}` : `The newest play in here is from ${fmtDay(A.day1)}, ${ago(n)}. A Spotify file is a snapshot, so anything since then is not on the shelves yet.${old ? ' Ask for a fresh one and drop it in: nothing you have now is lost.' : ''}`), h('div.btns', btn(o ? 'Open the new file' : old ? 'Order a new file' : 'Your file', () => o ? pick(app) : app.go('file')), o && btn('About your file', () => app.go('file'), 'line'))));
}

/* ---- the note that comes with a new delivery ---- */
export function openDelivery(app, d) {
  const A = app.A, r = (a, b) => h('div.rl', h('span', a), h('i', { 'aria-hidden': 'true' }), h('b', b)), s = d.song[0]; let shut; app.sound.play('printend');
  const b = h('div.box.deliv', { 'data-lenis-prevent': '' }, h('div.receipt', h('div.rc', h('div.rh', h('b', 'New delivery'), h('span', d.days > 1 ? [short(d.from), h('br'), `to ${short(d.to)}`] : short(d.to))), r('New plays', num(d.n)), r('Hours', hours(d.ms)), r('Songs you had never played', num(d.newSongs)), r('New artists', num(d.newArtists)), d.swapped > 0 && h('p.rs', `Your diary already had about ${num(d.swapped)} of these. The file’s copy is the better one, so it has taken over.`), h('p.rs', 'Thank you. Please come again.'))), h('div.dvt2', sleeve(app, s, { px: 300, badge: price(num(d.song[1]), 'plays') }), h('h3', 'Since last time'), h('p', 'Mostly ', h('b', app.nameOf(s)), ` by ${app.artistOf(s)}.`), d.climb && h('p', h('b', A.artists[d.climb.i].n), ` climbed from number ${d.climb.was + 1} to number ${d.climb.i + 1}.`), d.top === 0 && h('p', 'And you have a new number one song: ', h('b', A.songs[0].n), '.'), d.find && d.find[0] >= 0 && d.find[1] > 2 && h('p', 'Best find: ', h('b', A.artists[d.find[0]].n), `, ${plural(d.find[1], 'play')} already.`), h('div.btns', btn('Have a look round', () => shut()), btn('See the first new day', () => { shut(); app.day(d.from); }, 'line'))));
  shut = app.modal(b);
}

/* ---- the optional daily top-up ---- */
export async function topUp(app, { quiet } = {}) {
  const p = store.pref.get('lb', null), A = app.A; if (!p || !p.user || app.example || A.lite) return 0; const g = app.gen0 = (app.gen0 || 0) + 1;
  const L = await listensSince(p.user, A.loc[A.nReal - 1] - 14 * 3600), raw = K.extend(app.raw(), K.rowsOfListens(L, A.stats.zone)); store.pref.set('lb', { ...p, day: today(), at: Date.now() }); if (g !== app.gen0 || app.A !== A) return 0; if (!raw) { quiet || app.say('Nothing newer to add yet.'); return 0; }
  const B = new Archive(raw), n = B.nReal - A.nReal; if (quiet && (app.shutModal || app.shutSheet || app.film || scrollY > 200 || (app.tab && app.tab.id === 'games'))) { await app.keep(B); app.say(`${plural(n, 'new play')} came in. They will be on the shelves next time.`); return n; } app.swap(B); await app.keep(); app.say(`${plural(n, 'new play')} on the shelves.`); return n;
}

export const fileTab = {
  id: 'file', label: 'Your file', hidden: true,
  build(app) {
    const A = app.A, s = A.stats, n = K.ageOf(A), o = K.orderOf(), P = app.example;
    const sc = new Scene(app, 'file', sc => {
      sign(sc, { over: 'Stocked up to', main: fmtDay(A.day1, { short: true }), under: P ? 'by an invented listener' : n === 0 ? 'That is today' : `That was ${ago(n)}` }); sc.put('label', h('div.blab', h('small', 'Next delivery'), h('b', o ? 'On order' : 'None yet'), h('span', o ? `Due by ${short(o.by)}` : 'Order below')), { w: 320, h: 195 }); sc.put('clip', h('div.clipl', h('b', 'Stock list'), [['Plays', num(A.nReal)], ['Songs', num(A.nSongs)], ['Artists', num(A.nArtists)], ['Years', String(A.y1 - A.y0 + 1)]].map(([a, b]) => h('p', h('span', a), h('i', b)))), { w: 260, h: 340 });
    }, { label: 'The stockroom' });
    const again = section('cork', 'order', head('Order a new file', 'A Spotify file is a snapshot of the day it was made. Every so often, ask for a new one and drop it in here. Everything you have now is in the new one too, with the latest plays added on.'), guide(app), h('div.restock', sticker(['Every', '3 months'], { size: 128, c: '#2857B8' }), h('div', h('h3', 'How often?'), h('p', 'Spotify does not say how many times you can ask, only that one has to be finished before the next. Every few months is plenty. In between, there is a quicker way: tick “Account data” instead. It comes in about five days and covers the past year, and if you drop it in here only the plays you are missing are added.'), h('div.btns', btn('Remind me in three months', () => reminder(app)), btn('Open a new file', () => pick(app), 'line')))));
    const s1 = h('section.hero', sc.el, h('div.till', h('div.card0', tape(2), h('p.say', P ? h('b', 'This is the example’s stockroom.') : h('b', n >= K.STALE ? 'Been a while?' : 'All unpacked.'), P ? ' With your own file, this is where you keep it up to date.' : n >= K.STALE ? ' There is a good few weeks of music missing. Order a new file and restock the shop.' : ' When it starts to feel out of date, this is where you restock the shop.'), h('div.btns', btn(P ? 'Open your own file' : 'Open a new file', () => pick(app)), btn('How to get one', () => app.scrollTo(again), 'line')))));

    /* taking it with you, and forgetting it */
    const card = (t, p, ...b) => h('div.sheetp.fcard', h('h2', t), h('p', p), h('div.btns', b));
    const carry = section('plaster', 'carry', head('Look after it', 'Your archive lives in this browser, on this device, and nowhere else.'), h('div.fcards', card('Take it with you', 'Saves the whole shop as one small file. Open it on your phone or another computer with “Choose your file”, and it is all there without waiting for Spotify.', btn('Save a copy', async () => { if (P) return app.say('This is only the example.'); saveFile(new Blob([K.pack(app.raw())], { type: 'application/octet-stream' }), `listening-archive-${new Date(A.day1 * 864e5).toISOString().slice(0, 10)}.archive`); app.say('Saved to your downloads.'); })), card('Keep it on this device', 'Safari clears websites you have not opened for a week or so. Adding the shop to your home screen or Dock stops that, and gives you a way back in: use the Share button, then “Add to Home Screen” or “Add to Dock”.', btn('What is stored', () => openAbout(app), 'line')), card('What is in it', `${num(s.rows)} rows, of which ${num(A.nReal)} are plays of 30 seconds or more.${s.toppedUp ? ` ${num(s.toppedUp)} were added on after your last full file.` : ''}`, btn('How this is counted', () => openCount(app), 'line'))));

    /* the daily top-up */
    const p = store.pref.get('lb', null), src = sources(A), on = p && p.user && !P, box = h('div.sheetp.lbox', h('h2', on ? 'Your diary is on' : 'New plays every day'), h('p', on ? `The shop tops itself up from “${p.user}” whenever you open it.${src.n ? ` ${plural(src.n, 'play')} so far, starting on ${fmtDay(src.from)}.` : ''}` : ['This part is optional. ', h('a', { href: 'https://listenbrainz.org/', target: '_blank', rel: 'noopener' }, 'ListenBrainz'), ' is a free listening diary that can watch your Spotify. With one of those, new plays arrive by themselves and the record player shows what you are playing now.']), A.lite && !P && h('p.small', 'New plays can only be added to a full Extended streaming history. The record player works either way.'), h('div.btns', btn(on ? 'See what is on' : 'How it works', () => app.go('now')), on && !A.lite && btn('Check for new plays', async e => { const b = e.currentTarget; b.disabled = true; try { await topUp(app); } catch { app.say('ListenBrainz did not answer. Try again in a minute.'); } b.disabled = false; }, 'line')));
    const daily = section('wood', 'daily', h('div.split.even', h('div.side', head('Between files', 'Spotify only lets registered businesses offer everybody a “Log in with Spotify” button, and even then it only hands over your last 50 songs. So there is no log-in here. This is the nearest thing, if you want your shelves filling every day.')), box));
    return { el: h('div', s1, again, daily, carry), leave() { sc.gone(); } };
  }
};

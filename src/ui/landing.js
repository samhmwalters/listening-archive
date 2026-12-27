import gsap from 'gsap';
import { h, btn } from './dom.js';
import { Archive, num, fmtDay } from '../data/archive.js';
import * as store from '../data/store.js';
import { Scene, sign } from '../shop/scene.js';
import { arrive, head, note, pin, price, section, tape, tilt } from '../shop/bits.js';
import { player } from './overview.js';
import { guide, openDelivery, orderSlip } from './file.js';
import { lookIn } from './now.js';
import { parcel } from './parcel.js';
import * as K from '../data/restock.js';
import { cardOf, STAMPS } from '../data/daily.js';

// the delivery note: each file is ticked off as it is unpacked
export function readFiles(app, files) {
  if (app.reading) return; if (files.length === 1 && /\.archive$/i.test(files[0].name)) return openCopy(app, files[0]); app.reading = true; app.closeAll(); const A0 = performance.now(), n = h('b.un', '0'), roll = h('div.unl'), el = h('div.unpack', { role: 'status', 'aria-label': 'Unpacking your file' }, h('div.receipt', h('div.rc', h('div.rh', h('b', 'Delivery note'), h('span', 'Unpacking your records')), roll, h('p.rt', h('span', 'Lines read'), n)))); app.over.append(el); app.locked = true;
  let shown = 0, want = 0; const t = setInterval(() => { shown += (want - shown) * .3; n.textContent = num(shown); }, 60), line = (a, b) => { const e = h('div.rl', h('span', a), h('i'), h('b', b)); roll.append(e); while (roll.children.length > 7) roll.firstChild.remove(); app.sound.play('print', { vol: .4 }); };
  const w = new Worker(new URL('../data/worker.js', import.meta.url), { type: 'module' }), done = () => { clearInterval(t); w.terminate(); el.remove(); app.locked = false; app.reading = false; }; let was = 0;
  w.onerror = e => { done(); app.home({ message: 'This browser stopped while reading that file. If it is a phone, try again on a computer.' }); console.error(e.message); };
  w.onmessage = async e => {
    const d = e.data; if (d.type === 'file') { const y = d.name.match(/20\d\d(-20\d\d)?/); if (d.rows > was) line(y ? y[0].replace('-', ' to ') : 'Next box', '+' + num(d.rows - was)); was = want = d.rows; } if (d.type === 'sort') { want = d.rows; line('Putting them in order', 'now'); } if (d.type === 'error') { done(); app.home({ message: d.message, code: d.code }); }
    if (d.type === 'done') { const A = new Archive(d.archive), had = await store.get('archive'); let old = null; try { old = had && had.v === 3 ? new Archive(had) : null; } catch { /* an old copy that will not open */ } await new Promise(r => setTimeout(r, Math.max(0, 1900 - (performance.now() - A0)))); done(); await unpacked(app, A, old); }
  }; w.postMessage({ files });
}
// a first file, a newer one from the same person, or a one-year file that only fills the gap
async function unpacked(app, A, old) {
  if (old && !samePersonSafe(old, A)) old = null;
  if (old && A.lite && !old.lite) { const r = K.addYear(old, A), B = r && r.A; app.enter(B || old, { kept: true }); if (!B) { app.say('Nothing newer in that file. Your shelves already have it all.'); return; } K.cancelOrder(); app.keep(); openDelivery(app, { ...K.delivery(old, B, r.since, r.to), swapped: r.swapped }); return; }
  if (!old) { K.cancelOrder(); app.enter(A, { fresh: true }); app.keep(); return; }
  // plays the diary added since the last file must not make a newer file look older than it is
  const r = K.renew(old, A); if (r.older) { app.enter(old, { kept: true }); app.say(`That file stops on ${fmtDay(A.day1)}. You already have a newer one, so it stays.`); return; }
  const d = r.same ? null : K.delivery(old, r.A, r.since, r.to); app.enter(r.A, { kept: true }); app.keep(); if (!d) { app.say(r.same ? 'That is the file you already have. Nothing new in it.' : 'No newer plays in that one, but it knows more about the days it covers, so it has taken over.'); return; } K.cancelOrder(); openDelivery(app, { ...d, swapped: r.swapped });
}
const samePersonSafe = (a, b) => { try { return K.samePerson(a, b); } catch { return false; } };
export const rawOf = K.rawOf;
async function openCopy(app, file) { app.closeAll(); try { const A = new Archive(K.unpack(new Uint8Array(await file.arrayBuffer()))); app.enter(A, { kept: true }); await app.keep(); app.say('Everything is back on the shelves.'); } catch { app.A ? app.say('That copy will not open. It may have only half downloaded.') : app.home({ message: 'That copy will not open. It may have only half downloaded.' }); } }
export const pick = app => { const i = h('input', { type: 'file', accept: '.zip,.json,.archive,application/zip,application/octet-stream', multiple: true, onchange: () => i.files.length && readFiles(app, [...i.files]) }); i.click(); };
export async function openExample(app) { const { makeExample } = await import('../data/example.js'); app.catalog.seed = (await import('../data/example-covers.json')).default; app.enter(app._ex ||= new Archive(makeExample()), { example: true, fresh: true }); }

export function landing(app, error) {
  let deck; const wait = []; const sc = new Scene(app, 'landing', sc => {
    sign(sc, { over: 'The shop that only stocks what you’ve played', main: 'The Listening Archive', under: 'Every song you ever streamed, on the shelves' }); deck = player(app, sc);
    ['top0', 'top1', 'top2', 'top3', 'top4', 'top5', 'top6', 'top7', 'top8', 'top9', 'near', 'near2', 'near3'].forEach((k, i) => { if (!sc.has(k)) return; const b = h('div.face'); sc.put(k, b); wait.push([b, i]); }); stock();
  }, { label: 'The shop', bar: false, max: (w, full, mode) => mode === 'wide' ? Math.max(430, Math.min(full, w / 2)) : w * 1.32 });
  function stock() { const A = app._ex; if (!A || app.A) return; wait.splice(0).forEach(([b, i]) => { const t = A.tally('song')[i * 2]; if (!t) return; b.append(app.cover(t.i, 300)); if (i < 10 && i % 3 === 0) b.append(price(num(t.c), 'plays')); }); }
  Promise.all([import('../data/example.js'), import('../data/example-covers.json')]).then(([{ makeExample }, c]) => { if (app.A || app.challenged) return; app.catalog.seed = c.default; app._ex ||= new Archive(makeExample()); app.catalog.attach(app._ex); stock(); });
  const back = h('span', { style: { display: 'contents' } }); store.get('archive').then(k => { if (k && k.v === 3) back.append(btn(`Back to your ${num(k.nReal)} plays`, () => app.enter(new Archive(k), { kept: true }), 'line')); }).catch(() => {});
  const acts = () => h('div.btns', btn('Choose your Spotify zip', () => pick(app)), btn('Look round an example', () => openExample(app), 'line')), o = K.orderOf(), had = cardOf().s.length;
  const how = section('cork', 'how', h('header.hd', h('h2', 'Getting your file'), h('p', 'You only need one of the three files Spotify offers.')), guide(app), acts()); app.landingScene = sc;
  // something to come back for while the file is on its way. It needs no file at all
  const daily = section('wood', 'parcel', head('While you wait: today’s parcel', 'A record in brown paper, new every day and the same for everybody. Six guesses, and each wrong one tears off some paper.'), parcel(app, 'theirs', { compact: true }).el);
  return h('div.landing', h('main', h('section.hero', sc.el, h('div.till', h('div.card0.wel', tape(2), o && !error ? h('p.say', h('b', 'Your file is on its way.'), ` You asked for it on ${fmtDay(o.d, { year: false })}, so it should be here by ${fmtDay(o.by, { year: false })}. There is a parcel to open while you wait.`) : h('p.say', h('b', 'Come in, have a look round.'), ' Bring the file Spotify keeps on you and this turns it into a shop: every play on a shelf, every year on a poster, and a cat.'), error && h('p.err', { role: 'alert' }, error.message), h('div.btns', btn('Choose your Spotify zip', () => pick(app)), btn('Look round an example', () => openExample(app), 'line'), back), h('p.small', 'Your file is read here, on this device, and never uploaded. ', h('a', { href: '#how', onclick: e => { e.preventDefault(); app.scrollTo(how); } }, 'How to get it'), ' · ', h('a', { href: '#parcel', onclick: e => { e.preventDefault(); app.scrollTo(daily); } }, 'Today’s parcel'))))), app.toParcel ? [daily, how] : [how, daily], section('plaster', 'live', h('div.split.even', h('div.side', head('Or start with what is on now', 'A file knows the past. A listening diary knows the present. You can use either one, or both.')), lookIn(app)))),
    h('footer.foot', h('div.wrap', h('p', 'Your history is read inside this page and stays on this device. To show covers and play clips, the page asks Apple and Spotify about song and artist names. You can switch that off once you are inside. If you type in a ListenBrainz name, it asks ListenBrainz about that name too.'), h('p', 'Not affiliated with Spotify. Made by Sam Walters.'))));
}

import Lenis from 'lenis';
import gsap from 'gsap';
import { h, icon, clear, cover } from './ui/dom.js';
import { Archive, fmtDay, num } from './data/archive.js';
import { Catalog, size } from './net/catalog.js';
import { Sound } from './net/audio.js';
import * as store from './data/store.js';
import { landing, rawOf, readFiles } from './ui/landing.js';
import { todayTab } from './ui/today.js';
import { fileTab, topUp } from './ui/file.js';
import { shareTab } from './ui/share.js';
import { openTape, openWindow } from './ui/guest.js';
import { readTape, readWindow } from './data/links.js';
import { today } from './data/daily.js';
import { nowTab, openLive } from './ui/now.js';
import { cleanName, liveFor, Pretend } from './net/live.js';
import { overview } from './ui/overview.js';
import { days } from './ui/days.js';
import { years } from './ui/years.js';
import { music } from './ui/music.js';
import { places } from './ui/places.js';
import { habits } from './ui/habits.js';
import { stories } from './ui/stories.js';
import { games } from './games/index.js';
import { openSheet } from './ui/sheet.js';
import { openSearch } from './ui/search.js';
import { openCount, openAbout } from './ui/count.js';
import { film } from './ui/film.js';
import { disc } from './shop/bits.js';
import { dec, playChallenge } from './games/challenge.js';

export const TABS = [overview, nowTab, todayTab, days, years, music, places, habits, stories, games, shareTab, fileTab];
export const isoOf = day => new Date(day * 864e5).toISOString().slice(0, 10);

export class App {
  constructor() {
    this.root = document.getElementById('app'); this.subs = {}; this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; this.sized = size; this.barH = 0; this.trail = []; this.ys = new Map(); this.kn = Date.now(); this.k = this.kn; this.hold = 0; if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    this.catalog = new Catalog(this); this.sound = new Sound(this); this.lenis = this.reduced ? null : new Lenis({ lerp: .12, wheelMultiplier: 1 });
    this.main = h('div'); this.over = h('div'); this.root.append(this.main, this.over);
    gsap.ticker.add((t, dt) => { if (this.lenis && !this.locked) this.lenis.raf(performance.now()); if (this.dockEl && this.sound.playing) this.dockEl.pg.style.transform = `scaleX(${this.sound.progress})`; if (this.page && this.page.tick) this.page.tick(dt / 1000); this.nearHop(); if (this.film) this.film.tick(dt / 1000); });
    this.on('clip', () => this.dockState()); this.on('sound', () => this.soundButton()); this.on('catalog', () => this.artIn());
    addEventListener('keydown', e => this.key(e)); addEventListener('popstate', () => this.route(true)); addEventListener('pointerdown', e => { this.tapped = e.target; }, true); addEventListener('click', e => { this.tapped = e.target; this.tapT = performance.now(); }, true);
    // a flick of the wheel that is still coasting belongs to the page it was made on, not the one just opened
    addEventListener('wheel', e => { const t = performance.now(); if (t < this.hold) { e.preventDefault(); e.stopImmediatePropagation(); this.hold = Math.min(this.holdMax, t + 130); } }, { passive: false, capture: true }); addEventListener('resize', () => this.measure()); this.dropZone(); this.start();
  }
  on(n, f) { (this.subs[n] ||= new Set()).add(f); return () => this.subs[n].delete(f); }
  emit(n, ...a) { (this.subs[n] || []).forEach(f => f(...a)); }
  get wide() { return innerWidth > 820; }
  measure() { const v = this.top ? this.top.offsetHeight : 0; if (v !== this.barH) { this.barH = v; document.documentElement.style.setProperty('--bar', v + 'px'); } }

  async start() {
    if (location.hash.startsWith('#c=')) { const c = dec(location.hash.slice(3)); this.home(c ? undefined : { message: 'That challenge link is broken or incomplete. Ask your friend to copy it again.' }); if (c) { this.challenged = true; playChallenge(this, c); } return; }
    for (const [k, read, open, what] of [['#w=', readWindow, openWindow, 'shop window'], ['#m=', readTape, openTape, 'tape']]) if (location.hash.startsWith(k)) { const o = read(location.hash.slice(3)); if (o) { this.A = null; this.challenged = true; await open(this, o); } else this.home({ message: `That ${what} link is broken or incomplete. Ask your friend to copy it again.` }); return; }
    if (location.hash.startsWith('#n=')) { let n = ''; try { n = cleanName(decodeURIComponent(location.hash.slice(3))); } catch { /* broken link */ } if (n) { this.A = null; this.challenged = true; await openLive(this, n); } else this.home({ message: 'That link is broken or incomplete. Ask your friend to copy it again.' }); return; }
    this.toParcel = location.hash === '#parcel'; const kept = await store.get('archive'); if (kept && kept.v === 3) { if (this.toParcel) history.replaceState(null, '', '#/today/everyone'); try { this.enter(new Archive(kept), { kept: true }); return; } catch (e) { console.error(e); } } this.home(); if (this.toParcel) requestAnimationFrame(() => { const e = document.getElementById('parcel'); e && this.jump(this.topOf(e)); });
  }
  home(error) { this.closeAll(); this.sound.stop(); this.dropTrail(); if (this.page && this.page.leave) this.page.leave(); this.home0 = this.page = this.tab = this.A = null; this.air(); document.title = 'The Listening Archive'; document.documentElement.dataset.tab = 'landing'; clear(this.main); this.main.append(landing(this, error)); this.measure(); this.jump(0); history.replaceState(null, '', location.pathname + location.search); }
  enter(A, { example, fresh } = {}) { this.closeAll(); this.dropTrail(); if (this.page && this.page.leave) this.page.leave(); this.page = null; this.A = A; this.example = !!example; this.catalog.attach(A); this.air(); this.frame(); if (fresh) film(this, { offer: true }); else this.route(); const lb = store.pref.get('lb', null); if (lb && lb.user && !example && Date.now() - (lb.at || 0) > 36e5) setTimeout(() => this.A === A && topUp(this, { quiet: true }).catch(() => {}), 2500); }
  // the diary, if there is one, and the little light on its tab
  air() { this.offAir && this.offAir(); this.offAir = this.live = null; const lamp = on => document.documentElement.classList.toggle('onair', on), p = store.pref.get('lb', null); lamp(false); if (!this.A) return; if (this.example) { this.live = this._pretend ||= new Pretend(this.A); return; } if (p && p.user) { this.live = liveFor(p.user); this.offAir = this.live.on(l => lamp(l.state === 'live')); } }
  raw(A = this.A) { return rawOf(A); }
  async keep(A = this.A) { const ok = await store.set('archive', rawOf(A)); try { if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist(); } catch { /* not offered */ } return ok; }
  // the same shop with more on the shelves
  swap(A) { this.dropTrail(); this.A = A; this.catalog.attach(A); const y = scrollY; this.show(this.tab || TABS[0], [], { y }); }
  async forget() { await store.del('archive'); await store.clear('cat'); store.pref.clear(); this.home(); }

  /* ---- the frame round every page: a shelf of record dividers ---- */
  frame() {
    clear(this.main); this.nav = h('nav.tabs', { 'aria-label': 'Sections' }, TABS.filter(t => !t.hidden).map(t => h('a.tab', { href: '#/' + t.id, 'data-id': t.id, onclick: e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); this.visit(t.id); } }, h('span', t.label))));
    this.sbtn = h('button.tool', { type: 'button', onclick: () => this.sound.toggle() });
    this.home0 = h('div.home', h('a.mark', { href: '#/overview', onclick: e => { e.preventDefault(); this.visit('overview'); } }, 'The Listening Archive')); this.top = h('header.top', this.home0, this.nav, h('div.tools', h('button.tool', { type: 'button', 'aria-label': 'Search songs, artists and dates', title: 'Search ( / )', onclick: () => openSearch(this) }, icon('search'), h('span.lb', 'Search')), this.sbtn));
    this.body = h('main'); this.main.append(this.top, this.body); this.soundButton(); this.measure();
  }
  soundButton() { if (!this.sbtn) return; clear(this.sbtn).append(icon(this.sound.on ? 'on' : 'off'), h('span.lb', this.sound.on ? 'Sound on' : 'Sound off')); this.sbtn.setAttribute('aria-pressed', this.sound.on); this.sbtn.setAttribute('aria-label', this.sound.on ? 'Turn shop sounds off' : 'Turn shop sounds on'); }
  /* ---- getting about. Choosing a tab starts afresh. Being sent somewhere by a sticker, a flyer or a link leaves a return ticket ---- */
  route(pop) {
    if (!this.A) { if (pop && this.guest && !/^#[nwmc]=/.test(location.hash)) { this.guest = this.challenged = false; this.sound.stop(); if (this.page && this.page.leave) this.page.leave(); this.start(); } return; } const k = history.state && history.state.k, i = pop ? this.trail.findIndex(t => t.k === k && t.page) : -1; if (this.page) this.ys.set(this.k, scrollY); if (i >= 0) return this.restore(i);
    if (k) this.k = k; else history.replaceState({ k: this.k = ++this.kn }, '', location.href); this.dropTrail(); const [, id, ...rest] = location.hash.split('/'); this.show(TABS.find(t => t.id === id) || TABS[0], rest, { y: pop ? this.ys.get(k) : 0 });
  }
  visit(id, ...rest) { this.move(id, rest, false); }
  go(id, ...rest) { this.move(id, rest, !(id === 'games' && this.tab && this.tab.id === 'games')); }
  day(d) { this.go('days', isoOf(d)); }
  move(id, rest, ticket) {
    const u = '#/' + [id, ...rest].join('/'), was = ticket && this.page ? { k: this.k, tab: this.tab, page: this.page, nodes: [...this.body.childNodes], y: scrollY, ...this.where() } : null; this.ys.set(this.k, scrollY);
    if (location.hash !== u) { this.k = ++this.kn; history.pushState({ k: this.k }, '', u); } else if (was) was.k = 0;
    if (was && was.k) { this.trail.push(was); if (this.trail.length > 6) this.drop(this.trail.shift()); } else this.dropTrail(); this.show(TABS.find(t => t.id === id), rest, { kept: !!(was && was.k) });
  }
  // what was pressed, and what to call the place it was in
  where() {
    const f = this.from; this.from = null; if (f) return f; const e = this.tapped && this.body.contains(this.tapped) && performance.now() - this.tapT < 1500 ? this.tapped.closest('button,a') || this.tapped : null, b = e && e.closest('.band'), t = b && b.querySelector('h1,h2'); return { spot: e, text: t ? t.textContent.trim() : '' };
  }
  drop(t) { t.page && t.page.leave && t.page.leave(); }
  dropTrail() { while (this.trail.length) this.drop(this.trail.pop()); this.ticket(); }
  back() {
    const t = this.trail[this.trail.length - 1]; if (!t) return; if (!t.page) { this.trail.pop(); this.scrollTo(t.y); this.ticket(); this.glint(t.spot); return; }
    history.back(); setTimeout(() => { if (this.trail.includes(t)) this.restore(this.trail.indexOf(t)); }, 700);
  }
  restore(i) {
    const t = this.trail[i]; while (this.trail.length > i + 1) this.drop(this.trail.pop()); this.trail.pop(); this.closeAll(true); if (this.page && this.page.leave) this.page.leave(); this.k = t.k; this.page = t.page; this.dress(t.tab); this.body.replaceChildren(...t.nodes); this.jump(t.y); this.ticket(); this.sound.play('flip', { vol: .5 });
    if (!this.reduced) gsap.from(this.body, { opacity: 0, x: -18, duration: .35, ease: 'power2.out', clearProps: 'all' }); if (t.sheet) openSheet(this, ...t.sheet); else this.glint(t.spot);
  }
  glint(e) { if (!e || !e.isConnected) return; e.focus && e.focus({ preventScroll: true }); if (this.reduced || !e.animate) return; e.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.35) drop-shadow(0 0 14px #ffe9a8)' }, { filter: 'brightness(1)' }], { duration: 1100, delay: 200, easing: 'ease-in-out' }); }
  // the ticket takes the shop name's place at the front of the shelf
  ticket() {
    if (!this.home0) return; const t = this.trail[this.trail.length - 1], old = this.home0.querySelector('.slip'); if (old && t && old.t === t) return; old && old.remove(); this.home0.classList.toggle('has', !!t); if (!t) return this.measure();
    const small = t.page && t.text ? 'Back to ' + t.tab.label : 'Back to', big = t.text || t.tab.label, b = h('button.slip', { type: 'button', title: `Back to ${big} ( B )`, 'aria-label': `Back to ${big}`, onclick: () => this.back() }, icon(t.page ? 'left' : 'up'), h('span', h('small', small), h('b', big))); b.t = t; this.home0.append(b); if (!this.reduced) gsap.from(b, { y: -40, rotation: -9, opacity: 0, duration: .6, delay: .25, ease: 'back.out(1.9)', clearProps: 'all' }); this.measure();
  }
  dress(t) {
    this.tab = t; document.documentElement.dataset.tab = t.id; document.title = t.label + ' · The Listening Archive'; document.body.classList.remove('atdeck');
    this.nav.querySelectorAll('.tab').forEach(a => { const on = a.dataset.id === t.id; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on) this.nav.scrollLeft = a.offsetLeft - (this.nav.clientWidth - a.offsetWidth) / 2; });
    const css = getComputedStyle(document.documentElement).getPropertyValue('--wall').trim(); document.querySelector('meta[name=theme-color]').content = css || '#0E4646';
  }
  // be at this height now, whatever was still moving
  jump(y) {
    const set = () => { if (this.lenis) this.lenis.reset(); window.scrollTo({ top: y, behavior: 'instant' }); if (this.lenis) this.lenis.resize(); }, my = this.jumpN = (this.jumpN || 0) + 1; this.hold = performance.now() + 220; this.holdMax = this.hold + 900; set();
    let n = 0; const again = () => { if (my !== this.jumpN) return; if (Math.abs(scrollY - y) > 1) set(); if (++n < 3) requestAnimationFrame(again); }; requestAnimationFrame(again);
  }
  show(t, rest = [], { kept, y = 0 } = {}) {
    this.closeAll(true); if (!kept && this.page && this.page.leave) this.page.leave(); this.page && kept && this.page.pause && this.page.pause(); this.page = null; const same = this.tab === t; this.dress(t); this.body.replaceChildren(); this.jump(0);
    const p = this.page = t.build(this, rest); this.body.append(p.el); if (!p.bare) this.body.append(this.footer()); p.enter && p.enter(); if (!this.reduced && !same) gsap.from(this.body, { opacity: 0, y: 22, duration: .45, ease: 'power2.out', clearProps: 'all' }); this.jump(y); this.ticket();
    if (p.at && !y) requestAnimationFrame(() => { if (this.page === p) this.jump(this.topOf(p.at)); }); if (!this.mute1) this.sound.play('flip', { vol: .5 });
  }
  topOf(el) { return Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, el.getBoundingClientRect().top + scrollY - this.barH - 14)); }
  // a press that carries you down the same page leaves a ticket too, back up to where you pressed
  scrollTo(el, now) {
    if (now) return this.jump(typeof el === 'number' ? el : this.topOf(el)); const y = scrollY; if (el.nodeType && this.page && Math.abs(this.topOf(el) - y) > innerHeight * .8) { const top = this.trail[this.trail.length - 1], w = this.where(); if (w.spot) { if (top && !top.page) this.trail.pop(); this.trail.push({ y, spot: w.spot, text: w.text || (y < innerHeight * .6 ? 'the top' : 'where you were'), tab: this.tab }); this.ticket(); } }
    this.glide(el);
  }
  nearHop() { const t = this.trail[this.trail.length - 1]; if (!t || t.page) return; const d = Math.abs(scrollY - t.y); if (d > innerHeight * .5) t.left = true; else if (t.left && d < innerHeight * .25) { this.trail.pop(); this.ticket(); } }
  glide(el) { if (this.lenis) this.lenis.scrollTo(el, { force: true, offset: typeof el === 'number' ? 0 : -this.barH - 14 }); else if (typeof el === 'number') scrollTo(0, el); else scrollTo(0, el.getBoundingClientRect().top + scrollY - this.barH - 14); }
  footer() { const s = this.A.stats; return h('footer.foot', h('div.wrap', h('p', this.example ? 'This is an invented listener. Nobody’s real history is in it. ' : '', `${num(this.A.nReal)} plays of 30 seconds or more, out of ${num(s.rows)} rows. `, h('button', { type: 'button', onclick: () => openCount(this) }, 'How this is counted')), h('p', `Stocked up to ${fmtDay(this.A.day1)}. `, h('button', { type: 'button', onclick: () => this.go('file') }, 'Your file'), ' · ', h('button', { type: 'button', onclick: () => openAbout(this) }, 'Covers and credits'), ' · ', h('button', { type: 'button', onclick: () => this.home() }, this.example ? 'Open your own archive' : 'Open a different file')), h('p', 'Not affiliated with Spotify. Made by Sam Walters.'))); }

  /* ---- covers ---- */
  cover(song, px, cls) { return cover(this, song, px, cls); }
  withArt(song, fn) { const u = this.catalog.art(song, 300); if (u) fn(u); else (this._wait ||= new Map()).set(fn, song); }
  artIn() { if (!this._wait || !this.A) return; for (const [f, s] of this._wait) { const u = this.catalog.art(s, 300); if (u) { this._wait.delete(f); f(u); } } }

  /* ---- choosing a song, artist or album ---- */
  plays(kind, id) { return this.A.playsOf(kind, id); }
  topSong(kind, id) { const A = this.A, k = kind === 'artist' ? 'a' : 'al'; for (let i = 0; i < A.songs.length; i++) if (A.songs[i][k] === id) return i; return 0; }
  nameOf(s) { return this.A.songs[s].n; }
  artistOf(s) { return this.A.artists[this.A.songs[s].a].n; }
  open(kind, id, { play = kind === 'song' } = {}) { this.select(kind, id, { play, quiet: true }); openSheet(this, kind, id); }
  sheet(kind, id) { openSheet(this, kind, id); }
  select(kind, id, { play = false, quiet = false } = {}) { const list = this.plays(kind, id), song = kind === 'song' ? id : this.topSong(kind, id); this.sel = { kind, id, song, list }; if (!quiet) this.sound.play('slide', { vol: .7 }); if (!play && this.sound.playing && this.sound.song !== song) this.sound.stop(); this.dock(); if (play) this.listen(song); this.emit('select', this.sel); }
  listen(song, o) { return this.sound.clip(song, o).then(r => { if (r === 'none') this.say('No clip found for that one.'); return r; }); }
  deselect() { this.sel = null; this.sound.stop(); if (this.dockEl) { this.dockEl.remove(); this.dockEl = null; } document.body.classList.remove('docked', 'spinning'); this.emit('select', null); }
  dock() {
    if (this.dockEl) this.dockEl.remove(); const A = this.A, { kind, id, song, list } = this.sel, S = A.songs[song], name = kind === 'song' ? S.n : kind === 'artist' ? A.artists[id].n : A.albums[id].n, pg = h('i.pg', { style: { transform: 'scaleX(0)' } }), pb = h('button.sq', { type: 'button', onclick: () => this.sound.playing ? this.sound.stop() : this.listen(song) });
    this.dockEl = h('div.dock', { role: 'region', 'aria-label': 'Chosen music' }, h('span.deck', { 'aria-hidden': 'true' }, disc(this, song), cover(this, song, 120)), h('div.nm', h('b', name), h('span', `${kind === 'song' ? A.artists[S.a].n + ', ' : ''}${num(list.length)} ${list.length === 1 ? 'play' : 'plays'}`)), pb, h('button.sq', { type: 'button', 'aria-label': 'Open ' + name, title: 'Open', onclick: () => openSheet(this, kind, id) }, icon('more')), h('button.sq', { type: 'button', 'aria-label': 'Put ' + name + ' away', title: 'Close', onclick: () => this.deselect() }, icon('x')), pg);
    document.body.classList.add('docked'); this.dockEl.pg = pg; this.dockEl.pb = pb; this.over.append(this.dockEl); this.dockState();
  }
  dockState() { const d = this.dockEl; if (!d) return; const on = this.sound.playing || this.sound.state === 'finding'; document.body.classList.toggle('spinning', this.sound.playing); clear(d.pb).append(icon(on ? 'pause' : 'play')); d.pb.setAttribute('aria-label', on ? 'Stop the clip' : 'Play a clip'); if (!on) d.pg.style.transform = 'scaleX(0)'; }

  say(t) { if (this._toast) this._toast.remove(); const e = this._toast = h('div.toast', { role: 'status' }, t); this.over.append(e); setTimeout(() => e.remove(), 2600); }
  modal(box, { onclose } = {}) {
    this.shutModal && this.shutModal(); const back = document.activeElement, m = h('div.modal', { role: 'dialog', 'aria-modal': 'true', onclick: e => { if (e.target === m) shut(); } }, box), shut = this.shutModal = () => { m.remove(); this.shutModal = null; this.locked = false; onclose && onclose(); back && back.focus && back.focus({ preventScroll: true }); };
    m.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = [...m.querySelectorAll('input,button,a,textarea')].filter(x => x.offsetParent); if (!f.length) return; const a = document.activeElement; if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } });
    this.over.append(m); this.locked = true; const f = box.querySelector('input,button,a'); f && f.focus(); return shut;
  }
  closeAll(keepDock) { this.shutModal && this.shutModal(); this.shutSheet && this.shutSheet(); this.film && this.film.end(true); if (!keepDock && this.dockEl) this.deselect(); }
  key(e) {
    if (e.key === 'Escape') { if (this.film) this.film.end(); else if (this.shutModal) this.shutModal(); else if (this.shutSheet) this.shutSheet(); else if (this.sel) this.deselect(); return; }
    if (!this.A || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || e.metaKey || e.ctrlKey) { if (this.A && (e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); openSearch(this); } return; }
    if (this.shutModal || this.film) return; if (e.key === '/') { e.preventDefault(); openSearch(this); } if ((e.key === 'b' || e.key === 'B') && this.trail.length) { this.back(); return; } this.page && this.page.key && this.page.key(e);
  }
  dropZone() {
    let n = 0, z = null; const off = () => { n = 0; z && z.remove(); z = null; };
    addEventListener('dragenter', e => { if (![...(e.dataTransfer?.types || [])].includes('Files')) return; e.preventDefault(); if (!n++) { z = h('div.drop', h('b', 'Let go to open it')); this.over.append(z); } });
    addEventListener('dragover', e => { if (z) e.preventDefault(); }); addEventListener('dragleave', () => { if (n && !--n) off(); });
    addEventListener('drop', e => { if (!z) return; e.preventDefault(); off(); const f = [...e.dataTransfer.files]; if (f.length) readFiles(this, f); });
  }
}

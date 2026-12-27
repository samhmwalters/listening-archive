import { h, btn, clear } from '../ui/dom.js';
import { pref } from '../data/store.js';
import { sticker } from '../shop/bits.js';

export const bestOf = (app, id) => pref.get('best.' + (app.example ? 'ex.' : '') + id, 0);
export function saveBest(app, id, v) { const k = 'best.' + (app.example ? 'ex.' : '') + id, o = pref.get(k, 0); if (v > o) { pref.set(k, v); return true; } return false; }

// The bar at the top of every game
export function hud(app, name) { const s = h('span.sc'), r = h('span.rd'); return { el: h('div.hud', h('b', name), r, s, btn('All games', () => app.go('games'), 'tiny line')), set(score, right) { clear(s); score !== null && s.append(score); clear(r); right && r.append(right); } }; }
export async function share(app, text, url) { try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url ? text + '\n' + url : text); app.say('Copied. Paste it to a friend.'); } catch { app.modal(h('div.box', h('h3', 'Copy this'), h('textarea', { rows: 5, style: { width: '100%', font: 'inherit' } }, url ? text + '\n' + url : text))); } }
export const SITE = 'https://thelisteningarchive.netlify.app/';
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = a => a[Math.floor(Math.random() * a.length)];
export function finish(app, box, { title, lines, again, text, url, best }) { clear(box); if (best) app.sound.play('ding'); box.append(h('div.gcard.over', best && sticker(['Best', 'yet'], { size: 130 }), h('h2', title), lines.map(l => h('p.lead', l)), h('div.btns', btn('Play again', again), text && btn('Share it', () => share(app, text, url || SITE), 'line'), btn('All games', () => app.go('games'), 'line')))); box.querySelector('button').focus({ preventScroll: true }); }
// a stack of records that grows to a height between 0 and 1
export function pile(n = 34, col = i => `hsl(${(i * 47) % 360} 45% 45%)`) { const el = h('div.gpile', { 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => h('i', { style: { background: col(i), '--x': ((i * 37) % 9) - 4 + 'px' } }))); el.to = v => { const k = Math.max(1, Math.round(v * n)); [...el.children].forEach((e, i) => e.classList.toggle('on', i < k)); }; return el; }

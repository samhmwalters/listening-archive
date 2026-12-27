import { h } from './dom.js';
import { num } from '../data/archive.js';
import { onsee } from '../shop/bits.js';
// Bars you can read by eye, by keyboard and by screen reader. The tallest is named without asking.
export function bars(values, { labels, tip = (v, i) => `${labels ? labels[i] + ': ' : ''}${num(v)}`, onpick, height = 120, every = 1, mark = -1, name = 'Chart', quiet } = {}) {
  const max = Math.max(1, ...values), out = h('output.tip-line', { 'aria-live': 'polite' }, '\u00a0'), top = values.indexOf(Math.max(...values)), rest = () => { out.textContent = tip(values[top], top); };
  const el = h('div.bars', { role: 'group', 'aria-label': name, style: { height: height + 'px' }, onpointerleave: rest }, values.map((v, i) => {
    const b = h(onpick ? 'button.bar' : 'span.bar', { type: onpick ? 'button' : undefined, tabIndex: 0, role: onpick ? undefined : 'img', 'aria-label': tip(v, i), onclick: onpick && (() => onpick(i)) }, h('i', { style: { height: v ? Math.max(2, v / max * 100) + '%' : '0', '--i': i } }));
    if (i === (mark < 0 ? top : mark)) b.classList.add('mark'); const show = () => { out.textContent = tip(v, i); }; b.addEventListener('pointerenter', show); b.addEventListener('focus', show); return b;
  }));
  rest(); const box = h('div.chart', el, labels && h('div.axis', { 'aria-hidden': 'true' }, labels.map((l, i) => h('span', i % every ? '' : l))), !quiet && out); onsee(box, () => box.classList.add('go'), '0px 0px -10% 0px'); return box;
}
// shares of a whole, longest first, each with its own number
export function shares(rows, { total, onpick } = {}) {
  const T = total || rows.reduce((a, r) => a + r.n, 0), max = Math.max(...rows.map(r => r.n), 1);
  const el = h('ul.shares', rows.map((r, i) => h('li', h(onpick ? 'button' : 'div', { class: 'share' + (i ? '' : ' first'), type: onpick ? 'button' : undefined, onclick: onpick && (() => onpick(r)) }, h('span.lab', r.label), h('span.val', r.val || (100 * r.n / T < 1 && r.n ? 'under 1%' : Math.round(100 * r.n / T) + '%')), h('span.track', h('i', { style: { '--w': Math.max(.8, r.n / max * 100) + '%', '--i': i } })))))); onsee(el, () => el.classList.add('go'), '0px 0px -10% 0px'); return el;
}

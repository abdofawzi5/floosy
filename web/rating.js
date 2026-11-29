// Shared "worth it?" toggle pair (check-in card now, transaction detail later). All text comes from the caller.
// value: true | false | null. onChange(next) may return a promise; a rejection puts the old value back. Tapping the pressed one clears it.
import { h, ico } from './dom.js';

export const SPEND_KINDS = ['charge', 'refund', 'cash_expense']; // the only rows with cards and a rating

export function ratingToggle({ value = null, label, yes, no, onChange }) {
  let cur = value;
  const mk = (v, text, cls, icon) => h('button', { type: 'button', class: `rb ${cls}`, on: { click: async () => {
    const prev = cur;
    set(prev === v ? null : v);
    try { await onChange(cur); } catch { set(prev); }
  } } }, ico(icon), h('span', { text }));
  const up = mk(true, yes, 'up', 'check'), down = mk(false, no, 'down', 'x');
  const set = v => { cur = v; up.setAttribute('aria-pressed', String(v === true)); down.setAttribute('aria-pressed', String(v === false)); };
  set(cur);
  return h('div', { class: 'rate', role: 'group', 'aria-label': label }, up, down);
}

// Shared ranked bars: one row per item on one shared scale, optional budget tick, optional drill. No domain text or data here.
import { h, ico } from './dom.js';
import { chip, meter } from './ui.js';

// rows largest first -> first `n` plus one "Other" row built by makeOther(rest). Few rows: unchanged.
export function topWithOther(rows, n, makeOther) {
  return rows.length > n ? [...rows.slice(0, n), { ...makeOther(rows.slice(n)), isOther: true }] : rows;
}

// row: { id, label, tile (node), colour, value (number), amount (node), caption, captionIcon?, budget?, disabled?, muted?, isOther?, ariaLabel }
// empty: { title, body, action?: { label, href } } shown when there are no rows. note: muted line under the list (not shown when empty).
export function rankList({ rows, onDrill, empty, note }) {
  if (!rows.length) return h('div', { class: 'chart-empty' }, ico('over'), h('div', {}, h('p', {}, h('strong', { text: empty.title })), h('p', { class: 'small', text: empty.body }),
    empty.action && h('a', { class: 'btn btn-ghost', href: empty.action.href, text: empty.action.label })));
  const scale = Math.max(...rows.map(r => Math.max(r.value, r.budget ?? 0)));
  const list = h('ul', { class: 'catlist' }, rows.map(r => {
    const kids = [r.tile,
      h('span', { class: 'cr-main' },
        h('span', { class: 'cr-t' }, h('span', { class: `cr-n${r.muted ? ' muted' : ''}` }, h('strong', { text: r.label }), r.disabled && chip.disabled()), r.amount),
        meter({ value: r.value, max: scale, tick: r.budget, decorative: true, color: r.colour }),
        h('span', { class: 'cap muted' }, r.captionIcon && [ico(r.captionIcon), ' '], r.caption))];
    return h('li', {}, r.isOther || !onDrill ? h('div', { class: 'catrow', role: 'group', 'aria-label': r.ariaLabel }, ...kids)
      : h('button', { type: 'button', class: 'catrow', 'aria-label': r.ariaLabel, on: { click: () => onDrill(r.id) } }, ...kids));
  }));
  return note ? h('div', {}, list, h('p', { class: 'small muted' }, ico('info'), ' ', note)) : list;
}

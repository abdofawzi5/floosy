// Shared accessible tabs (task 109). tabs(container, { tabs:[{id,label}], active, onChange, label? }) renders a tablist and one
// hidden-until-selected panel per tab. Returns { panels:{id:el}, select(id), destroy() }. Caller fills the panels.
// Deep link: `tab` param in the hash query (#screen?tab=id&x=y); other params are kept; updated with replaceState.
import { h } from './dom.js';
import { t } from './i18n.js';

const S = { en: { sections: 'Sections' }, ar: { sections: 'الأقسام' } };

const hashParams = () => { const i = location.hash.indexOf('?'); return new URLSearchParams(i < 0 ? '' : location.hash.slice(i + 1)); };
const hashBase = () => { const i = location.hash.indexOf('?'); return i < 0 ? location.hash : location.hash.slice(0, i); };

export function tabs(container, { tabs: list, active, onChange, label }) {
  const ids = list.map(x => x.id), uid = `tabs${++tabs.n}`;
  const valid = id => ids.includes(id);
  const fromHash = () => { const v = hashParams().get('tab'); return valid(v) ? v : null; };
  let cur = fromHash() ?? (valid(active) ? active : ids[0]);

  const btns = {}, panels = {};
  const tablist = h('div', { class: 'tablist', role: 'tablist', 'aria-label': label ?? t(S, 'sections') },
    ...list.map(({ id, label: l }) => (btns[id] = h('button', {
      class: 'tab', type: 'button', role: 'tab', id: `${uid}-tab-${id}`, 'aria-controls': `${uid}-panel-${id}`,
      text: l, on: { click: () => select(id), keydown: onKey },
    }))));
  for (const { id } of list) panels[id] = h('div', { class: 'tabpanel', role: 'tabpanel', id: `${uid}-panel-${id}`, 'aria-labelledby': `${uid}-tab-${id}`, tabindex: '0' });
  container.replaceChildren(h('div', { class: 'tabbar' }, tablist), ...Object.values(panels));

  function paint(focus) {
    for (const id of ids) {
      const on = id === cur;
      btns[id].setAttribute('aria-selected', String(on)); btns[id].tabIndex = on ? 0 : -1; panels[id].hidden = !on;
    }
    if (focus) btns[cur].focus();
    btns[cur].scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  function select(id, focus = false, fire = true) {
    if (!valid(id)) return;
    const changed = id !== cur; cur = id; paint(focus);
    const p = hashParams(); p.set('tab', id);
    history.replaceState(null, '', `${hashBase()}?${p}`); // replace, not push: tab clicks leave no Back history
    if (changed && fire) onChange?.(id);
  }
  function onKey(e) {
    const rtl = getComputedStyle(tablist).direction === 'rtl', i = ids.indexOf(cur);
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
    const j = step != null ? (i + step + ids.length) % ids.length : e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : null;
    if (j == null) return;
    e.preventDefault(); select(ids[j], true);
  }
  // The app router handles hashchange first (it re-renders on tab change); this only syncs the tab state.
  const onHash = () => { const v = fromHash(); if (v && v !== cur) { const was = cur; cur = v; paint(false); if (was !== v) onChange?.(v); } };
  addEventListener('hashchange', onHash);

  paint(false);
  return { panels, select: id => select(id), destroy: () => removeEventListener('hashchange', onHash) };
}
tabs.n = 0;

// Settings host: a tabbed screen (shared tabs.js). Each tab module exports render(panel); only the visited tab loads.
import { h } from '../dom.js';
import { t } from '../i18n.js';
import { tabs } from '../tabs.js';
import { stateError } from '../ui.js';

const T = {
  en: { title: 'Settings', label: 'Settings sections', view: 'View', categories: 'Categories', tags: 'Tags', rates: 'Rates', features: 'Features' },
  ar: { title: 'الإعدادات', label: 'أقسام الإعدادات', view: 'العرض', categories: 'التصنيفات', tags: 'الوسوم', rates: 'الأسعار', features: 'الميزات' },
};
const tr = k => t(T, k);

// id -> module loader.
const LOADERS = {
  view: () => import('./settings-view.js'),
  categories: () => import('./settings-categories.js'),
  tags: () => import('./settings-tags.js'),
  rates: () => import('./settings-rates.js'),
  features: () => import('./settings-features.js'),
};

let current; // tabs control of the visible Settings, so a re-render or leaving the screen can remove its hashchange listener

export async function render(container) {
  current?.destroy();
  const body = h('div', { class: 'settings' });
  container.replaceChildren(h('div', { class: 'page-h' }, h('h1', { text: tr('title') })), body);

  const loaded = new Set();
  const show = async id => {
    if (loaded.has(id) || !LOADERS[id]) return;
    loaded.add(id);
    const panel = ctl.panels[id], mod = await LOADERS[id]();
    try { await mod.render(panel); } catch (e) { console.error(e); stateError(panel, { onRetry: () => mod.render(panel) }); }
  };
  const ctl = tabs(body, { tabs: Object.keys(LOADERS).map(id => ({ id, label: tr(id) })), active: 'view', label: tr('label'), onChange: show });
  current = ctl;
  const onLeave = () => { if (!location.hash.startsWith('#settings')) { ctl.destroy(); removeEventListener('hashchange', onLeave); } };
  addEventListener('hashchange', onLeave);
  // tabs() picked the initial tab from the hash; the visible panel is the one not hidden.
  await show(Object.keys(ctl.panels).find(id => !ctl.panels[id].hidden));
}

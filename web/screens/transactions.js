import { h } from '../dom.js';
import { t } from '../i18n.js';

const T = {
  en: { title: 'Transactions', soon: 'Coming soon' },
  ar: { title: 'المعاملات', soon: 'قريبًا' },
};

export function render(container, params) {
  container.replaceChildren(h('div', { class: 'page-h' }, h('h1', { text: t(T, 'title') })), h('p', { class: 'muted', text: t(T, 'soon') }));
}

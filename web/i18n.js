import { getLang, saveLang } from './prefs.js';

let cur = getLang();
const apply = () => { const r = document.documentElement; r.lang = cur; r.dir = cur === 'ar' ? 'rtl' : 'ltr'; };
apply();

export const lang = () => cur;
export function setLang(l) {
  cur = l === 'ar' ? 'ar' : 'en';
  saveLang(cur); apply();
  window.dispatchEvent(new Event('floosy:lang'));
}
// table = { en: {key: 'text {var}'}, ar: {...} }. Result is plain text: put it in the DOM with textContent only.
export const t = (table, key, vars = {}) =>
  (table[cur]?.[key] ?? table.en[key] ?? key).replace(/\{(\w+)\}/g, (_, n) => vars[n] ?? '');
export const setTitle = label => { document.title = `${label} · ${cur === 'ar' ? 'فلوسي' : 'floosy'}`; };

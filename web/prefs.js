const LANG = 'floosy.lang', THEME = 'floosy.theme';

export const getLang = () => (localStorage.getItem(LANG) === 'ar' ? 'ar' : 'en');
export const saveLang = l => localStorage.setItem(LANG, l);

export const getTheme = () => { const v = localStorage.getItem(THEME); return v === 'light' || v === 'dark' ? v : null; };
// null = follow the OS (no data-theme attribute).
export function setTheme(v) { localStorage.setItem(THEME, v); applyTheme(); }
export function applyTheme() {
  const v = getTheme(), el = document.documentElement;
  if (v) el.dataset.theme = v; else delete el.dataset.theme;
}
export const effectiveTheme = () => getTheme() ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

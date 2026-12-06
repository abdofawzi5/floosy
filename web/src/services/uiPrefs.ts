import type { Direction, Mode } from '../theme';

export type Lang = 'en' | 'ar';
export type ThemeChoice = 'light' | 'dark' | 'system';

// Same keys and values as web/prefs.js, so the choice carries over at cutover.
export const LANG_KEY = 'floosy.lang';
export const THEME_KEY = 'floosy.theme';

export const readLang = (store: Pick<Storage, 'getItem'>): Lang => (store.getItem(LANG_KEY) === 'ar' ? 'ar' : 'en');

export function readTheme(store: Pick<Storage, 'getItem'>): ThemeChoice {
  const v = store.getItem(THEME_KEY);
  return v === 'light' || v === 'dark' ? v : 'system';
}

export const saveLang = (store: Pick<Storage, 'setItem'>, lang: Lang): void => store.setItem(LANG_KEY, lang);

/** 'system' removes the key: the old app also stored nothing when following the OS. */
export function saveTheme(store: Pick<Storage, 'setItem' | 'removeItem'>, theme: ThemeChoice): void {
  if (theme === 'system') store.removeItem(THEME_KEY);
  else store.setItem(THEME_KEY, theme);
}

export const directionOf = (lang: Lang): Direction => (lang === 'ar' ? 'rtl' : 'ltr');

export const resolveMode = (theme: ThemeChoice, systemDark: boolean): Mode =>
  theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

/** Current month as YYYY-MM. */
export const currentMonth = (now: Date): string => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

/** Document title, same format as web/i18n.js setTitle. */
export const titleFor = (label: string, lang: Lang): string => `${label} · ${lang === 'ar' ? 'فلوسي' : 'floosy'}`;

import { useUiStore } from '../stores/uiStore';
import type { Lang } from '../services/uiPrefs';

export interface StringTable<K extends string> {
  en: Record<K, string>;
  ar: Record<K, string>;
}

/** Declares a table. A key missing from `ar` (or extra in it) fails typecheck. */
export function defineStrings<const E extends Record<string, string>>(table: { en: E; ar: Record<keyof E, string> }): StringTable<keyof E & string> {
  return table;
}

/** `{name}` placeholders are filled from vars. The result is plain text: render it as a React child only. */
export function translate<K extends string>(table: StringTable<K>, lang: Lang, key: K, vars: Record<string, string | number> = {}): string {
  return table[lang][key].replace(/\{(\w+)\}/g, (_, n: string) => String(vars[n] ?? ''));
}

export function useT<K extends string>(table: StringTable<K>): (key: K, vars?: Record<string, string | number>) => string {
  const lang = useUiStore((s) => s.lang);
  return (key, vars) => translate(table, lang, key, vars);
}

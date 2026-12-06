// Pure helpers for searchable option lists. No DOM.
import type { Lang } from './format';

export type Option = { value: string; label?: string; labelAr?: string; disabled?: boolean };

/** Lower-case; Arabic: drop diacritics and tatweel, fold alef variants. */
export const normalize = (s: unknown): string =>
  String(s ?? '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا');

export const optLabel = (o: Pick<Option, 'label' | 'labelAr'>, lang: Lang): string =>
  (lang === 'ar' ? o.labelAr || o.label : o.label || o.labelAr) ?? '';

export function filterOptions<T extends Pick<Option, 'label' | 'labelAr'>>(options: T[], q: string): T[] {
  const n = normalize(q).trim();
  return n ? options.filter((o) => normalize(`${o.label ?? ''} ${o.labelAr ?? ''}`).includes(n)) : options;
}

/** Multiple mode: add v to the array, or drop it when present. */
export const toggleValue = <T>(arr: T[], v: T): T[] => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

/** Next enabled index from `from` in direction dir (+1/-1), no wrap; -1 if none. */
export function nextEnabled(items: { disabled?: boolean }[], from: number, dir: 1 | -1): number {
  for (let i = from + dir; i >= 0 && i < items.length; i += dir) if (!items[i]?.disabled) return i;
  return -1;
}

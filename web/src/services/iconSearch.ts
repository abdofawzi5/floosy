// Pure helpers for the icon picker: search the Lucide library, and move around a grid with the arrow keys.
import { libName, type IconLib } from './iconLib';

/** Library names matching q: prefix first, then substring, then tag. Empty query gives []. */
export function searchIcons(lib: IconLib, query: string, limit = 60): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const pre: string[] = [];
  const sub: string[] = [];
  const tag: string[] = [];
  for (const name of Object.keys(lib).sort()) {
    if (name.startsWith(q)) pre.push(name);
    else if (name.includes(q)) sub.push(name);
    else if (lib[name]?.t?.some((t) => t.toLowerCase().includes(q))) tag.push(name);
  }
  return [...pre, ...sub, ...tag].slice(0, limit);
}

/** Library names not already shown as suggestions, sorted. */
export const browseIcons = (lib: IconLib, suggested: readonly string[]): string[] => {
  const skip = new Set(suggested.map((k) => libName(k)));
  return Object.keys(lib).sort().filter((k) => !skip.has(k));
};

/** Next index for an arrow key in a grid of n cells with `cols` columns; -1 = stay. */
export function nextIndex(i: number, key: string, n: number, cols: number, rtl: boolean): number {
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: cols, ArrowUp: -cols }[key];
  if (step === undefined) return -1;
  const j = i + step;
  return j < 0 || j >= n ? -1 : j;
}

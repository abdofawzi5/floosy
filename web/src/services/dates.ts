// Pure day checks. Days are 'YYYY-MM-DD' calendar dates.
export const ms = (d: string): number => Date.parse(`${d}T00:00:00Z`);
export const validDay = (d: string | null | undefined): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(d ?? '') && !Number.isNaN(ms(d ?? '')) && new Date(ms(d ?? '')).toISOString().slice(0, 10) === d;

export type RangeError = '' | 'both' | 'order' | 'invalid';

/** '' when fine. Both empty is fine (no range). */
export function rangeError(since: string, until: string): RangeError {
  if (!since && !until) return '';
  if (!since || !until) return 'both';
  if (!validDay(since) || !validDay(until)) return 'invalid';
  return until < since ? 'order' : '';
}

export type PresetNames = { month: string; last: string; three: string; year: string };
export type RangePreset = { value: string; label: string; range: () => { from: string; to: string } };

/** Presets from a Cairo "today" (YYYY-MM-DD); both ends inclusive. */
export function rangePresets(today: string, names: PresetNames): RangePreset[] {
  const [y = 0, m = 1] = today.split('-').map(Number);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const first = (yy: number, mm: number) => iso(new Date(Date.UTC(yy, mm - 1, 1)));
  return [
    { value: 'month', label: names.month, range: () => ({ from: first(y, m), to: today }) },
    { value: 'last', label: names.last, range: () => ({ from: first(y, m - 1), to: iso(new Date(Date.UTC(y, m - 1, 0))) }) },
    { value: 'three', label: names.three, range: () => ({ from: first(y, m - 2), to: today }) },
    { value: 'year', label: names.year, range: () => ({ from: `${y}-01-01`, to: today }) },
  ];
}

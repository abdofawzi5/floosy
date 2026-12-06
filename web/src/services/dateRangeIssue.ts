import { rangeError, type RangePreset } from './dates';

export type RangeIssue = '' | 'missingFrom' | 'missingTo' | 'reversed' | 'invalid';

/** Which message the date-range control shows for a from/to pair. '' when fine. */
export function rangeIssue(from: string, to: string): RangeIssue {
  if (!from) return 'missingFrom';
  if (!to) return 'missingTo';
  const e = rangeError(from, to);
  return e === 'order' ? 'reversed' : e === 'invalid' ? 'invalid' : '';
}

/** Value of the preset that equals the pair, or null. */
export function activePreset(presets: RangePreset[], from: string, to: string): string | null {
  return presets.find((p) => { const r = p.range(); return r.from === from && r.to === to; })?.value ?? null;
}

// Pure day checks shared by the date-range control and the screens. Days are 'YYYY-MM-DD' calendar dates. No DOM.
export const ms = d => Date.parse(`${d}T00:00:00Z`);
export const validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && new Date(ms(d)).toISOString().slice(0, 10) === d;

// -> '' when fine, else 'both' | 'order' | 'invalid'. Both empty is fine (no range).
export function rangeError(since, until) {
  if (!since && !until) return '';
  if (!since || !until) return 'both';
  if (!validDay(since) || !validDay(until)) return 'invalid';
  return until < since ? 'order' : '';
}

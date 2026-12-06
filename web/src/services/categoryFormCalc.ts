const BUDGET = /^\d+(\.\d{1,2})?$/;

/** undefined = invalid, null = no budget. */
export function parseBudget(raw: string): number | null | undefined {
  const s = raw.trim().replace(/,/g, '');
  if (!s) return null;
  return BUDGET.test(s) && Number(s) > 0 ? Number(s) : undefined;
}

const NAME_MAX = 40;
export const validName = (s: string): boolean => s.trim().length > 0 && s.trim().length <= NAME_MAX;

/** A tag link is active unless it ended on or before today (Cairo dates compare as strings). */
export const activeLinks = <T extends { until: string | null }>(links: readonly T[], today: string): T[] =>
  links.filter((l) => !l.until || l.until > today);

/** First preset colour no user category uses, else 0. */
export const freeColor = (used: readonly (number | null)[]): number =>
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find((i) => !used.includes(i)) ?? 0;

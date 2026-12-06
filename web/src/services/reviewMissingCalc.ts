// Pure: what each Review item is missing (design: docs/design/subs-review-missing, section 3). No DOM, no fetch.
// B (link website) is the only website case and a subscription is never listed twice for it.
// Needs cairoMonth (format.ts, task 346).
import type { ReviewItem, Subscription, SubscriptionLink } from '../types/domain';
import { cairoMonth } from './format';
import { matchLinks, type LinkedTx, type SubRow } from './subLinksCalc';
import { needsLook, noCycle } from './subSummaryCalc';

// Owner rule (2026-12-04): Review never asks about data older than this. Old data stays in the database.
export const REVIEW_FROM = '2025-01-01';
const recent = (r: SubRow) => !r.last_charge || r.last_charge >= REVIEW_FROM; // no date (orphan link) is not old data

export type MissingGroup =
  | { case: 'A'; items: { review: ReviewItem }[] }
  | { case: 'B'; items: { link: SubscriptionLink }[] }
  | { case: 'D'; items: { row: SubRow }[] }
  | { case: 'E' | 'F'; items: { row: SubRow; link: SubscriptionLink | null }[] }
  | { case: 'G'; items: { month: string; count: number }[] };

// ratePending: transactions with rate_pending. linked: transactions that carry a subscription link.
// Groups in order A B D E F G, non-empty only. Skipped D items are not stored, so D comes back every visit.
export function missing({ review = [], subs = [], links = [], ratePending = [], linked = [] }: {
  review?: ReviewItem[]; subs?: Subscription[]; links?: SubscriptionLink[]; ratePending?: { occurred_at: string }[]; linked?: LinkedTx[];
}): MissingGroup[] {
  const { rows, orphans } = matchLinks(subs, links, linked);
  const months = new Map<string, number>();
  for (const t of ratePending) { const m = cairoMonth(t.occurred_at); months.set(m, (months.get(m) ?? 0) + 1); }
  const groups: MissingGroup[] = [];
  const add = (g: MissingGroup) => { if (g.items.length) groups.push(g); };
  add({ case: 'A', items: review.map(r => ({ review: r })) });
  add({ case: 'B', items: links.filter(l => !l.app_domain).map(l => ({ link: l })) });
  add({ case: 'D', items: rows.filter(r => recent(r) && needsLook(r) && !r.orphan && !r.link && !r.linkedTo).map(r => ({ row: r })) });
  add({ case: 'E', items: rows.filter(r => recent(r) && r.differs).map(r => ({ row: r, link: r.link })) });
  add({ case: 'F', items: noCycle([...rows, ...orphans]).filter(recent).map(r => ({ row: r, link: r.link })) });
  add({ case: 'G', items: [...months].filter(([m]) => m >= REVIEW_FROM.slice(0, 7)).sort().map(([month, count]) => ({ month, count })) });
  return groups;
}

type Dated = { occurred_at: string | null };
/** Rate-pending transactions whose month still has no USD rate (a rate already entered closes the gap). Rows without a date are dropped. */
export function ratePendingWithoutRate(rows: Dated[], rateMonths: { month: string }[]): { occurred_at: string }[] {
  const have = new Set(rateMonths.map((r) => r.month.slice(0, 7)));
  return rows.flatMap((r) => (r.occurred_at !== null && !have.has(cairoMonth(r.occurred_at)) ? [{ occurred_at: r.occurred_at }] : []));
}

// Nav badge: every group except D and H (suggestions, not gaps).
export const badgeCount = (groups: { case: string; items: unknown[] }[]) =>
  groups.filter(g => g.case !== 'D' && g.case !== 'H').reduce((n, g) => n + g.items.length, 0);

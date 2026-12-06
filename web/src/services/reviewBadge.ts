// Nav badge for Review: the same count as web/screens/review-missing.js badgeCount, without card H (suggestions never count).
import { db } from './supabase';
import { cairoMonth } from './format';
import { unwrapList } from './referenceData';
import { badgeCount, missing } from './reviewMissingCalc';
import type { LinkedTx } from './subLinksCalc';

type Dated = { occurred_at: string | null };
const dated = <T extends Dated>(rows: T[]): (T & { occurred_at: string })[] =>
  rows.filter((r): r is T & { occurred_at: string } => r.occurred_at !== null);

/** Rate-pending transactions whose month still has no USD rate (a rate already entered closes the gap). */
export function ratePendingWithoutRate(rows: Dated[], rateMonths: { month: string }[]): { occurred_at: string }[] {
  const have = new Set(rateMonths.map((r) => r.month.slice(0, 7)));
  return dated(rows).filter((r) => !have.has(cairoMonth(r.occurred_at)));
}

export async function fetchReviewBadge(): Promise<number> {
  const [review, subs, links, pending, fx, linked] = await Promise.all([
    db.from('v_review').select('*'),
    db.from('subscriptions').select('*'),
    db.from('subscription_links').select('*'),
    db.from('v_transactions').select('occurred_at').eq('rate_pending', true),
    db.from('fx_rates').select('month').eq('currency', 'USD'),
    // Same query as web/data.js linkedCharges.
    db.from('v_transactions').select('id, merchant_id, occurred_at, currency, amount, kind, subscription_link_id, subscription_link_source')
      .eq('kind', 'charge').or('subscription_link_id.not.is.null,subscription_link_source.in.(manual,claude)')
      .order('occurred_at', { ascending: false }).limit(5000),
  ]);
  const linkedTx: LinkedTx[] = dated(unwrapList(linked));
  const groups = missing({
    review: unwrapList(review), subs: unwrapList(subs), links: unwrapList(links),
    ratePending: ratePendingWithoutRate(unwrapList(pending), unwrapList(fx)), linked: linkedTx,
  });
  return badgeCount(groups);
}

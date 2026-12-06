// Review "what's missing" reads: cards B to G in one query, card H (same-price suggestions) in another. Errors throw.
import { db } from './supabase';
import { unwrapList } from './referenceData';
import { missing, ratePendingWithoutRate, REVIEW_FROM, type MissingGroup } from './reviewMissingCalc';
import { amountSuggestions, type AmountSuggestion, type SuggestTx } from './subAmountSuggestCalc';
import { fetchLinkedCharges, fetchLinks, fetchSubscriptions } from './subscriptionsData';

/** A group of the missing cards (case A is the category inbox, read by reviewData). */
export type ReviewGroup = Exclude<MissingGroup, { case: 'A' }>;

export async function fetchMissingGroups(): Promise<ReviewGroup[]> {
  const [subs, links, linked, pending, fx] = await Promise.all([
    fetchSubscriptions(), fetchLinks(), fetchLinkedCharges(),
    db.from('v_transactions').select('occurred_at').eq('rate_pending', true),
    db.from('fx_rates').select('month').eq('currency', 'USD'),
  ]);
  const groups = missing({ subs, links, linked, ratePending: ratePendingWithoutRate(unwrapList(pending), unwrapList(fx)) });
  return groups.flatMap((g) => (g.case === 'A' ? [] : [g]));
}

const PAGE = 1000;
const COLS = 'id, merchant_id, occurred_at, currency, amount, kind, subscription_link_id, subscription_link_source';

/** Charges the bank bill could not place, for merchants with 2+ links. No request when no merchant has 2+ links. */
export async function fetchAmountSuggestions(): Promise<AmountSuggestion[]> {
  const links = await fetchLinks();
  const count = new Map<string, number>();
  for (const l of links) if (l.merchant_id) count.set(l.merchant_id, (count.get(l.merchant_id) ?? 0) + 1);
  const ids = [...count].filter(([, n]) => n > 1).map(([m]) => m);
  if (!ids.length) return [];
  const rows: SuggestTx[] = [];
  for (let from = 0; ; from += PAGE) { // page past the row cap; order by id keeps pages stable
    const page = unwrapList(
      await db.from('v_transactions').select(COLS).eq('subscription_link_source', 'auto').is('subscription_link_id', null)
        .in('kind', ['charge', 'refund', 'declined']).in('merchant_id', ids).gte('occurred_at', `${REVIEW_FROM}T00:00:00+02:00`)
        .order('id').range(from, from + PAGE - 1),
    );
    rows.push(...page.flatMap((r) => (r.id && r.occurred_at ? [{ ...r, id: r.id, occurred_at: r.occurred_at }] : [])));
    if (page.length < PAGE) break;
  }
  return amountSuggestions(links, rows);
}

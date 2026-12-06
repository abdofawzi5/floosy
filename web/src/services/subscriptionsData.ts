// Subscriptions screen reads. One function per query key; unwrapped and typed here, never in a component.
import { db } from './supabase';
import { unwrapList } from './referenceData';
import { cairoDay } from './checkinCalc';
import { shownSubscriptions, type LinkedTx } from './subLinksCalc';
import type { Subscription, SubscriptionLink } from '../types/domain';
import type { DatesById } from './subWatchCalc';

export type MerchantMeta = { id: string; app_domain: string | null; logo_data: string | null; category_id: string | null };

// Every subscriptions read goes through here, so a merchant marked "not a subscription" is hidden everywhere (433).
export const fetchSubscriptions = async (): Promise<Subscription[]> =>
  shownSubscriptions(unwrapList(await db.from('subscriptions').select('*, merchants!subscriptions_merchant_id_fkey(not_subscription)')));
export const fetchLinks = async (): Promise<SubscriptionLink[]> => unwrapList(await db.from('subscription_links').select('*'));

// Same query as web/data.js linkedCharges (and reviewBadge.ts).
export async function fetchLinkedCharges(): Promise<LinkedTx[]> {
  const rows = unwrapList(
    await db.from('v_transactions').select('id, merchant_id, occurred_at, currency, amount, kind, subscription_link_id, subscription_link_source')
      .eq('kind', 'charge').or('subscription_link_id.not.is.null,subscription_link_source.in.(manual,claude)')
      .order('occurred_at', { ascending: false }).limit(5000),
  );
  return rows.flatMap((r) => (r.occurred_at === null ? [] : [{ ...r, occurred_at: r.occurred_at }]));
}

export async function fetchMerchantMeta(ids: readonly string[]): Promise<MerchantMeta[]> {
  if (!ids.length) return [];
  return unwrapList(await db.from('merchants').select('id, app_domain, logo_data, category_id').in('id', [...ids]));
}

// Date (YYYY-MM-DD) of the newest bank (non-manual) row, or null.
export async function fetchLatestBankSms(): Promise<string | null> {
  const rows = unwrapList(await db.from('v_transactions').select('occurred_at').neq('source', 'manual').order('occurred_at', { ascending: false }).limit(1));
  return rows[0]?.occurred_at?.slice(0, 10) ?? null;
}

// Charge dates per subscription id, for the watch cards. shortcut: one page (1000 rows) of charges; page it if someone has more.
export async function fetchChargeDates(subs: readonly { id: string; merchant_id: string | null }[]): Promise<DatesById> {
  const subOf = new Map(subs.map((s) => [s.merchant_id ?? s.id, s.id]));
  if (!subOf.size) return {};
  const rows = unwrapList(await db.from('v_transactions').select('merchant_id, occurred_at').eq('kind', 'charge').in('merchant_id', [...subOf.keys()]));
  const out: DatesById = {};
  for (const x of rows) {
    const id = x.merchant_id === null ? undefined : subOf.get(x.merchant_id);
    if (id !== undefined && x.occurred_at !== null) (out[id] ??= []).push(cairoDay(x.occurred_at));
  }
  return out;
}

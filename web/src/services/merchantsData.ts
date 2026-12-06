import { db } from './supabase';
import { unwrapList } from './referenceData';
import type { EditPatch } from './merchantsCalc';
import type { Merchant, SubscriptionLink } from '../types/domain';

export type LinkKey = Pick<SubscriptionLink, 'currency' | 'amount' | 'merchant_id'>;

const fail = (error: { message: string } | null): void => {
  if (error) throw new Error(error.message);
};

// logo_data is at most ~28 KB per merchant and most are null: one query is fine for one owner.
export const fetchMerchantList = async (): Promise<Merchant[]> => unwrapList(await db.from('v_merchants').select('*'));

export const fetchLinkKeys = async (): Promise<LinkKey[]> =>
  unwrapList(await db.from('subscription_links').select('merchant_id,currency,amount'));

// merchants.category_id is not null: "No category" writes 'uncategorised'.
export async function setMerchantCategory({ id, categoryId }: { id: string; categoryId: string }): Promise<void> {
  fail((await db.from('merchants').update({ category_id: categoryId }).eq('id', id)).error);
}

export async function updateMerchant({ id, patch }: { id: string; patch: EditPatch }): Promise<void> {
  fail((await db.from('merchants').update(patch).eq('id', id)).error);
}

/** true = "not a subscription": every screen hides this merchant's detected subscriptions (433). */
export async function setNotSubscription({ id, value }: { id: string; value: boolean }): Promise<void> {
  fail((await db.from('merchants').update({ not_subscription: value }).eq('id', id)).error);
}

/** Permanent (migration 024, owner only). Returns how many transactions moved, or null when the answer has no count. */
export async function mergeMerchants({ keep, merge }: { keep: string; merge: string[] }): Promise<number | null> {
  const { data, error } = await db.rpc('merge_merchants', { keep, merge });
  fail(error);
  if (data && typeof data === 'object' && !Array.isArray(data) && typeof data.moved_tx === 'number') return data.moved_tx;
  return null;
}

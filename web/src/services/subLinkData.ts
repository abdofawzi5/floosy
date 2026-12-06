// Subscription-link writes (the link dialog). One function per call; errors throw.
import { db } from './supabase';
import type { Database } from '../types/database';
import type { SubscriptionLink } from '../types/domain';
import type { LinkRecord } from './subLinkForm';

export type NewLink = Database['public']['Tables']['subscription_links']['Insert'];

const fail = (error: { message: string } | null): void => {
  if (error) throw new Error(error.message);
};

export async function updateLink({ id, rec }: { id: number; rec: LinkRecord }): Promise<void> {
  fail((await db.from('subscription_links').update(rec).eq('id', id)).error);
}

/** Returns the new id. */
export async function createLink(rec: NewLink): Promise<number> {
  const { data, error } = await db.from('subscription_links').insert(rec).select('id').single();
  fail(error);
  return data?.id ?? 0;
}

export async function deleteLink(id: number): Promise<void> {
  fail((await db.from('subscription_links').delete().eq('id', id)).error);
}

/** What "Undo" inserts back: the row without its id, logo and server-set stamps. */
export const restorable = (l: SubscriptionLink): NewLink => ({
  name: l.name, plan: l.plan, amount: l.amount, currency: l.currency, cycle: l.cycle, merchant_id: l.merchant_id,
  category_id: l.category_id, next_renewal: l.next_renewal, app_domain: l.app_domain, note: l.note,
});

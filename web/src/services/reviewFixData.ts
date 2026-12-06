// Review "what's missing" writes. One function per call; errors throw.
import { db } from './supabase';
import { unwrap } from './referenceData';
import type { SubscriptionLink } from '../types/domain';

export type LinkPatch = Partial<Pick<SubscriptionLink, 'app_domain' | 'amount' | 'cycle'>>;

export const patchLink = async ({ id, patch }: { id: number; patch: LinkPatch }): Promise<void> => {
  unwrap(await db.from('subscription_links').update(patch).eq('id', id));
};

/** Resolves with how many rows were written. Guarded: only charges still automatic and unlinked are written, so a charge the owner changed meanwhile is kept. `linkId` null = a normal transaction. */
export const relinkCharges = async ({ ids, linkId }: { ids: string[]; linkId: number | null }): Promise<number> => {
  const rows = unwrap(await db.from('transactions').update({ subscription_link_id: linkId, subscription_link_source: 'manual' })
    .in('id', ids).eq('subscription_link_source', 'auto').is('subscription_link_id', null).select('id'));
  return rows?.length ?? 0;
};

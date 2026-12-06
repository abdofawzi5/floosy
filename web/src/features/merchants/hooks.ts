import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { invalidateKeys } from '../../services/queryClient';
import { droppedLinks } from '../../services/merchantsCalc';
import { fetchLinkKeys, fetchMerchantList, mergeMerchants, setMerchantCategory, setNotSubscription, updateMerchant } from '../../services/merchantsData';

export const useMerchantList = () => useQuery({ queryKey: queryKeys.merchants.list(), queryFn: fetchMerchantList });

// The keys each mutation refreshes. Nothing else is invalidated and the page never reloads.
export const CATEGORY_KEYS = [queryKeys.merchants.all, queryKeys.ref.merchants(), queryKeys.transactions.all, queryKeys.subscriptions.all, queryKeys.overview.all, queryKeys.review.all] as const;
export const RENAME_KEYS = [queryKeys.merchants.all, queryKeys.ref.merchants(), queryKeys.transactions.all, queryKeys.subscriptions.all, queryKeys.review.all] as const;
export const MERGE_KEYS = [...RENAME_KEYS, queryKeys.overview.all] as const;
// "Not a subscription": the merchant list (its switch) and every subscriptions read, incl. Review's missing cards.
export const NOT_SUB_KEYS = [queryKeys.merchants.all, queryKeys.subscriptions.all, queryKeys.review.missing()] as const;

function useInvalidating<V, R>(mutationFn: (v: V) => Promise<R>, keys: readonly (readonly unknown[])[]) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => invalidateKeys(client, keys),
  });
}

export const useSetCategory = () => useInvalidating(setMerchantCategory, CATEGORY_KEYS);
export const useRenameMerchant = () => useInvalidating(updateMerchant, RENAME_KEYS);
export const useMergeMerchants = () => useInvalidating(mergeMerchants, MERGE_KEYS);
export const useSetNotSubscription = () => useInvalidating(setNotSubscription, NOT_SUB_KEYS);

/** Reads the links fresh (the count must match what the RPC will drop) and counts the ones the merge drops. */
export function useDroppedLinks() {
  const client = useQueryClient();
  return async (keep: string, merge: string[]): Promise<number> =>
    droppedLinks(await client.fetchQuery({ queryKey: queryKeys.merchants.links(), queryFn: fetchLinkKeys, staleTime: 0 }), keep, merge);
}

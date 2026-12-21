import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { queryKeys, TAG_SPEND_KEYS } from '../../services/queryKeys';
import { invalidateKeys } from '../../services/queryClient';
import { fetchLinks } from '../../services/subscriptionsData';
import { fetchTagRanges } from '../../services/tagsApi';
import {
  deleteTransaction, fetchTagContext, fetchTxDetail, restoreTransaction, setTagExclusion, setTransactionTag, setWorthIt, updateTransaction, type TxRow,
} from '../../services/txDetailData';

// The keys each change refreshes. Nothing else is invalidated and the page never reloads.
// A save or delete can change the lists, the month totals and charts, the report, the review queue, subscription matches, account and merchant totals.
export const MONEY_KEYS: readonly QueryKey[] = [
  queryKeys.transactions.all, queryKeys.overview.all, queryKeys.report.all, queryKeys.review.all,
  queryKeys.subscriptions.all, queryKeys.ref.linkedCharges(), queryKeys.accounts.all, queryKeys.merchants.all,
];
// A tag (hand-added or removed from an inherited one) can flip is_spend, so it refreshes every spend view, not only the tag cards.
export const TAG_KEYS: readonly QueryKey[] = TAG_SPEND_KEYS;
// A rating changes the list row and the regret cards only.
export const WORTH_KEYS: readonly QueryKey[] = [queryKeys.transactions.all, queryKeys.overview.regret(), queryKeys.checkin.all];

export const useTxDetail = (id: string) => useQuery({ queryKey: queryKeys.transactions.detail(id), queryFn: () => fetchTxDetail(id) });
export const useTagContext = (row: TxRow) =>
  useQuery({ queryKey: queryKeys.transactions.tags(row.id), queryFn: () => fetchTagContext(row.account_id, row.category_id) });
export const useTagRanges = (enabled: boolean) => useQuery({ queryKey: queryKeys.settings.tagRanges(), queryFn: fetchTagRanges, enabled });
export const useSubLinks = (enabled: boolean) => useQuery({ queryKey: queryKeys.subscriptions.links(), queryFn: fetchLinks, enabled });

function useInvalidating<V, R>(mutationFn: (v: V) => Promise<R>, keys: readonly QueryKey[]) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => invalidateKeys(client, keys) });
}

export const useSaveTransaction = () => useInvalidating(updateTransaction, MONEY_KEYS);
export function useDeleteTransaction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: deleteTransaction,
    // Drop the deleted row's own query first, so the open dialog does not refetch a row that is gone.
    onSuccess: (_done, id) => {
      client.removeQueries({ queryKey: queryKeys.transactions.detail(id) });
      return invalidateKeys(client, MONEY_KEYS);
    },
  });
}
export const useRestoreTransaction = () => useInvalidating(restoreTransaction, MONEY_KEYS);
export const useToggleTag = () => useInvalidating(setTransactionTag, TAG_KEYS);
export const useExcludeTag = () => useInvalidating(setTagExclusion, TAG_KEYS);
export const useSetWorth = () => useInvalidating(setWorthIt, WORTH_KEYS);

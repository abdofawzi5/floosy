import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { invalidateKeys } from '../../services/queryClient';
import { assignMerchants, fetchReviewItems, fetchUnreviewed } from '../../services/reviewData';
import { setReviewed } from '../../services/txDetailData';

export const useReviewItems = () => useQuery({ queryKey: queryKeys.review.items(), queryFn: fetchReviewItems });

// The keys an assignment refreshes: the list, the nav badge, the merchant lists and the months whose spending moves. Nothing else; the page never reloads.
export const ASSIGN_KEYS = [queryKeys.review.items(), queryKeys.review.badge(), queryKeys.ref.merchants(), queryKeys.merchants.all, queryKeys.transactions.all, queryKeys.overview.all] as const;

export function useAssign() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: assignMerchants,
    onSuccess: () => invalidateKeys(client, ASSIGN_KEYS),
  });
}

export const useUnreviewed = () => useQuery({ queryKey: queryKeys.review.unreviewed(), queryFn: () => fetchUnreviewed() });

// Marking changes that row's detail, the Transactions list (its chip) and the unreviewed card. Not the inbox, the missing cards or the badge.
export const REVIEWED_KEYS = [queryKeys.transactions.all, queryKeys.review.unreviewed()] as const;

export function useSetReviewed() {
  const client = useQueryClient();
  return useMutation({ mutationFn: setReviewed, onSuccess: () => invalidateKeys(client, REVIEWED_KEYS) });
}

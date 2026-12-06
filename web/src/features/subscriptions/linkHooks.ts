import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { invalidateKeys } from '../../services/queryClient';
import { fetchCharges, scopeKey, type ChargesScope } from '../../services/subChargesData';
import { createLink, deleteLink, updateLink } from '../../services/subLinkData';

// The keys a link change refreshes: the subscriptions cards, the charge-to-link matches, and the lists that show a charge's link or category.
// Nothing else is invalidated and the page never reloads.
export const LINK_KEYS = [queryKeys.subscriptions.all, queryKeys.ref.linkedCharges(), queryKeys.transactions.all, queryKeys.review.all] as const;

function useInvalidating<V, R>(mutationFn: (v: V) => Promise<R>) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => invalidateKeys(client, LINK_KEYS) });
}

export const useUpdateLink = () => useInvalidating(updateLink);
export const useCreateLink = () => useInvalidating(createLink);
export const useDeleteLink = () => useInvalidating(deleteLink);

export const useCharges = (scope: ChargesScope) => useQuery({ queryKey: queryKeys.subscriptions.charges(scopeKey(scope)), queryFn: () => fetchCharges(scope) });

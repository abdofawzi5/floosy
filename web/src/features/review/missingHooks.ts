import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { invalidateKeys } from '../../services/queryClient';
import { patchLink, relinkCharges } from '../../services/reviewFixData';
import { fetchAmountSuggestions, fetchMissingGroups } from '../../services/reviewMissingData';
import { saveRate } from '../../services/settingsApi';

export const useMissingGroups = () => useQuery({ queryKey: queryKeys.review.missing(), queryFn: fetchMissingGroups });
export const useAmountSuggestions = () => useQuery({ queryKey: queryKeys.review.suggestions(), queryFn: fetchAmountSuggestions });

// The only keys each write refreshes (a test checks them); the page never reloads and the category inbox is left alone.
// A link field (website, price, cycle) changes the cards and the Subscriptions screen.
export const PATCH_KEYS: readonly QueryKey[] = [queryKeys.review.missing(), queryKeys.review.suggestions(), queryKeys.review.badge(), queryKeys.subscriptions.all];
// A US dollar rate changes the cards, the rates lists and every figure that shows converted amounts.
export const RATE_KEYS: readonly QueryKey[] = [queryKeys.review.missing(), queryKeys.review.badge(), queryKeys.ref.rates(), queryKeys.settings.fxRates(), queryKeys.usd.all, queryKeys.overview.all, queryKeys.transactions.all];
// Linking charges to an app (or marking them normal) changes the suggestions, the matches and the lists of charges.
export const RELINK_KEYS: readonly QueryKey[] = [queryKeys.review.suggestions(), queryKeys.review.missing(), queryKeys.review.badge(), queryKeys.subscriptions.all, queryKeys.ref.linkedCharges(), queryKeys.transactions.all];

function useKeyed<V, R>(mutationFn: (v: V) => Promise<R>, keys: readonly QueryKey[]) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => invalidateKeys(client, keys) });
}

export const usePatchLink = () => useKeyed(patchLink, PATCH_KEYS);
export const useSaveUsdRate = () => useKeyed(({ month, rate }: { month: string; rate: number }) => saveRate(month, rate, false), RATE_KEYS);
export const useRelink = () => useKeyed(relinkCharges, RELINK_KEYS);

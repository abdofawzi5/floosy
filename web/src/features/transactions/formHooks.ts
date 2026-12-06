import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { fetchMerchantTxCount, fetchTxForm, saveTransaction, setHidden, TagsNotSaved } from '../../services/txFormData';
import { MONEY_KEYS } from './detailHooks';

// The keys an add, edit, hide or unhide refreshes: lists, month totals and charts (incl. the cash check and KPIs), report, review queue,
// subscription matches, account and merchant totals. Nothing else is invalidated and the page never reloads.
export const FORM_KEYS: readonly QueryKey[] = MONEY_KEYS;

export const useTxForm = (id: string | null) =>
  useQuery({ queryKey: queryKeys.transactions.form(id ?? ''), queryFn: () => fetchTxForm(id ?? ''), enabled: id !== null, gcTime: 0 });
export const useMerchantTxCount = (merchantId: string | null) =>
  useQuery({ queryKey: queryKeys.transactions.merchantCount(merchantId ?? ''), queryFn: () => fetchMerchantTxCount(merchantId ?? ''), enabled: merchantId !== null });

export function useSaveTxForm() {
  const client = useQueryClient();
  const refresh = () => Promise.all(FORM_KEYS.map((queryKey) => client.invalidateQueries({ queryKey })));
  // A row saved with failed tags is still saved: refresh the lists, then let the form offer the tag retry.
  return useMutation({ mutationFn: saveTransaction, onSuccess: refresh, onError: (e) => (e instanceof TagsNotSaved ? refresh() : undefined) });
}

export function useHideTx() {
  const client = useQueryClient();
  return useMutation({ mutationFn: setHidden, onSuccess: () => Promise.all(FORM_KEYS.map((queryKey) => client.invalidateQueries({ queryKey }))) });
}

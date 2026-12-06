import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { fetchAccounts, saveAccount } from '../../services/accountsData';

export const useAccounts = () => useQuery({ queryKey: queryKeys.accounts.list(), queryFn: fetchAccounts });

// Everything a save can change: the accounts list and the account reference (names elsewhere).
export const SAVE_ACCOUNT_KEYS = [queryKeys.accounts.all, queryKeys.ref.accounts()] as const;

// onSettled: a half-done save still changed rows, so the keys refresh on error too.
export function useSaveAccount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: saveAccount,
    onSettled: () => Promise.all(SAVE_ACCOUNT_KEYS.map((queryKey) => client.invalidateQueries({ queryKey }))),
  });
}

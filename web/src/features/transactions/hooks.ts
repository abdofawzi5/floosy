import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { fetchAccounts, fetchLatestBankSms, fetchSpendTotal, fetchTransactionsPage } from '../../services/transactionsData';
import type { TxFilters } from '../../services/transactionFilters';
import type { TxItem } from '../../services/transactionRow';

/** One query per filter set; the Hidden list has its own key. Rows de-duplicate across pages. */
export const useTransactionList = (f: TxFilters) =>
  useInfiniteQuery({
    queryKey: f.show === 'hidden' ? queryKeys.transactions.hidden() : queryKeys.transactions.list(f),
    queryFn: ({ pageParam }) => fetchTransactionsPage(f, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.rows.length, 0);
      return loaded < last.total ? loaded : undefined;
    },
    select: (data) => {
      const seen = new Set<string>();
      const rows: TxItem[] = data.pages.flatMap((p) => p.rows).filter((r) => !seen.has(r.id) && seen.add(r.id));
      return { rows, total: data.pages[0]?.total ?? 0 };
    },
  });

export const useSpendTotal = (f: TxFilters) =>
  useQuery({ queryKey: queryKeys.transactions.sum(f), queryFn: () => fetchSpendTotal(f), enabled: f.show !== 'hidden' });

export const useAccounts = () => useQuery({ queryKey: queryKeys.ref.accounts(), queryFn: fetchAccounts });
export const useLatestBankSms = () => useQuery({ queryKey: queryKeys.ref.latestBankSms(), queryFn: fetchLatestBankSms });

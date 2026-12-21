import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider, type QueryKey, type UseMutationResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { queryKeys } from '../../services/queryKeys';
import { useSaveTransaction, useSetWorth, useToggleTag } from './detailHooks';
import { useSaveTxForm } from './formHooks';
import { useSetReviewed } from '../review/hooks';

vi.mock('../../services/txDetailData', () => ({
  updateTransaction: vi.fn(async () => {}), setReviewed: vi.fn(async () => {}), setWorthIt: vi.fn(async () => {}), setTransactionTag: vi.fn(async () => {}),
  deleteTransaction: vi.fn(), restoreTransaction: vi.fn(), fetchTxDetail: vi.fn(), fetchTagContext: vi.fn(),
}));
vi.mock('../../services/txFormData', () => ({
  saveTransaction: vi.fn(async () => 'tx-1'), setHidden: vi.fn(), fetchTxForm: vi.fn(), fetchMerchantTxCount: vi.fn(),
  TagsNotSaved: class extends Error {},
}));

// One cached card per group, plus groups a transaction change must not touch.
const seeded: Record<string, QueryKey> = {
  list: queryKeys.transactions.list({ month: '2026-11' }),
  kpis: queryKeys.overview.kpis('2026-11'),
  regret: queryKeys.overview.regretMonth('2026-11'),
  report: queryKeys.report.all,
  accounts: queryKeys.accounts.all,
  checkin: queryKeys.checkin.all,
  categories: queryKeys.ref.categories(),
  tags: queryKeys.ref.tags(),
  settings: queryKeys.ref.settings(),
  unreviewed: queryKeys.review.unreviewed(),
};

/** Runs one mutation against a client holding the seeded cards; returns which cards were marked stale. */
async function stale<V>(use: () => UseMutationResult<unknown, Error, V>, vars: V) {
  const client = new QueryClient();
  for (const key of Object.values(seeded)) client.setQueryData(key, { fresh: true });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(use, { wrapper });
  await act(async () => { await result.current.mutateAsync(vars); });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  return Object.keys(seeded).filter((name) => client.getQueryState(seeded[name] as QueryKey)?.isInvalidated);
}

test('saving a transaction refreshes the list, overview, report and accounts cards', async () => {
  // Arrange
  const use = () => useSaveTransaction();
  // Act
  const names = await stale(use, { id: 'tx-1', rec: { note: 'x' } });
  // Assert
  expect(names).toEqual(['list', 'kpis', 'regret', 'report', 'accounts', 'unreviewed']);
});

test('saving a transaction leaves reference data and settings alone', async () => {
  // Arrange
  const use = () => useSaveTransaction();
  // Act
  const names = await stale(use, { id: 'tx-1', rec: { note: 'x' } });
  // Assert
  expect(names.filter((n) => ['categories', 'tags', 'settings'].includes(n))).toEqual([]);
});

test('toggling a tag refreshes the accounts card, because a tag can make a transfer spending', async () => {
  // Arrange
  const use = () => useToggleTag();
  // Act
  const names = await stale(use, { id: 'tx-1', tagId: 't-1', on: true });
  // Assert
  expect(names).toContain('accounts');
});

test('toggling a tag refreshes the list, overview, report, accounts and review cards', async () => {
  // Arrange
  const use = () => useToggleTag();
  // Act
  const names = await stale(use, { id: 'tx-1', tagId: 't-1', on: true });
  // Assert
  expect(names).toEqual(['list', 'kpis', 'regret', 'report', 'accounts', 'unreviewed']);
});

test('rating a purchase refreshes only the list, regret and check-in cards', async () => {
  // Arrange
  const use = () => useSetWorth();
  // Act
  const names = await stale(use, { id: 'tx-1', value: true });
  // Assert
  expect(names).toEqual(['list', 'regret', 'checkin']);
});

test('saving the form refreshes the accounts card for the cash check', async () => {
  // Arrange
  const use = () => useSaveTxForm();
  // Act
  const names = await stale(use, { id: null, insert: null, update: {}, have: new Set<string>(), want: new Set<string>() });
  // Assert
  expect(names).toContain('accounts');
});

test('saving the form leaves the category and tag lists alone', async () => {
  // Arrange
  const use = () => useSaveTxForm();
  // Act
  const names = await stale(use, { id: null, insert: null, update: {}, have: new Set<string>(), want: new Set<string>() });
  // Assert
  expect(names.filter((n) => ['categories', 'tags'].includes(n))).toEqual([]);
});

test('marking reviewed refreshes only the list and the unreviewed card', async () => {
  // Arrange
  const use = () => useSetReviewed();
  // Act
  const names = await stale(use, { id: 'manual:tx-1', reviewed: true });
  // Assert
  expect(names).toEqual(['list', 'unreviewed']);
});

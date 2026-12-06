import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { mergeMerchants, setMerchantCategory, setNotSubscription, updateMerchant } from '../../services/merchantsData';
import { queryKeys } from '../../services/queryKeys';
import { useMergeMerchants, useRenameMerchant, useSetCategory, useSetNotSubscription } from './hooks';
import { MAX, useMergeFlow } from './useMergeFlow';
import type { Merchant } from '../../types/domain';

vi.mock('../../services/merchantsData', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../services/merchantsData')>(),
  mergeMerchants: vi.fn(),
  setMerchantCategory: vi.fn(),
  setNotSubscription: vi.fn(),
  updateMerchant: vi.fn(),
}));

const seeded = [
  queryKeys.merchants.list(), queryKeys.ref.merchants(), queryKeys.transactions.hidden(), queryKeys.overview.trend(),
  queryKeys.review.items(), queryKeys.subscriptions.list(), queryKeys.accounts.list(), queryKeys.ref.tags(),
];

/** A client with one cached entry per key; returns which of them a mutation marked stale. */
function setup<V>(hook: () => { mutateAsync: (v: V) => Promise<unknown> }) {
  const client = new QueryClient();
  seeded.forEach((k) => client.setQueryData(k, []));
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(hook, { wrapper });
  const stale = () => seeded.filter((k) => client.getQueryState(k)?.isInvalidated).map((k) => k.join('/'));
  return { result, stale };
}

test('a category change leaves accounts alone', async () => {
  // Arrange
  vi.mocked(setMerchantCategory).mockResolvedValue();
  const { result, stale } = setup(useSetCategory);

  // Act
  await act(() => result.current.mutateAsync({ id: 'm1', categoryId: 'food' }));

  // Assert
  expect(stale()).toEqual(['merchants/list', 'ref/merchants', 'transactions/hidden', 'overview/trend', 'review/items', 'subscriptions/list']);
});

test('"not a subscription" refreshes only merchants and subscriptions', async () => {
  // Arrange
  vi.mocked(setNotSubscription).mockResolvedValue();
  const { result, stale } = setup(useSetNotSubscription);

  // Act
  await act(() => result.current.mutateAsync({ id: 'm1', value: true }));

  // Assert
  expect(stale()).toEqual(['merchants/list', 'subscriptions/list']);
});

test('a rename refreshes subscriptions but not the overview', async () => {
  // Arrange
  vi.mocked(updateMerchant).mockResolvedValue();
  const { result, stale } = setup(useRenameMerchant);

  // Act
  await act(() => result.current.mutateAsync({ id: 'm1', patch: { display_name: 'New name' } }));

  // Assert
  expect(stale()).toEqual(['merchants/list', 'ref/merchants', 'transactions/hidden', 'review/items', 'subscriptions/list']);
});

test('a merge refreshes the rename keys and the overview, never accounts', async () => {
  // Arrange
  vi.mocked(mergeMerchants).mockResolvedValue(3);
  const { result, stale } = setup(useMergeMerchants);

  // Act
  await act(() => result.current.mutateAsync({ keep: 'm1', merge: ['m2'] }));

  // Assert
  expect(stale()).toEqual(['merchants/list', 'ref/merchants', 'transactions/hidden', 'overview/trend', 'review/items', 'subscriptions/list']);
});

test('a failed merge refreshes nothing', async () => {
  // Arrange
  vi.mocked(mergeMerchants).mockRejectedValue(new Error('boom'));
  const { result, stale } = setup(useMergeMerchants);

  // Act
  await act(() => result.current.mutateAsync({ keep: 'm1', merge: ['m2'] }).catch(() => undefined));

  // Assert
  expect(stale()).toEqual([]);
});

test('the merge picker offers no more merchants once 50 are selected', () => {
  // Arrange
  const rows = Array.from({ length: 52 }, (_, i) => ({ id: `m${i}`, tx_count: 0, spent_egp: 0 }) as Merchant);
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useMergeFlow(rows, (k) => k, 'en'), { wrapper });
  // Act
  act(() => result.current.start('m0'));
  for (let i = 1; i < MAX; i++) act(() => result.current.add(`m${i}`));
  // Assert
  expect(result.current.candidates).toHaveLength(0);
});

import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { saveAccount } from '../../services/accountsData';
import { queryKeys } from '../../services/queryKeys';
import { useSaveAccount } from './hooks';

vi.mock('../../services/accountsData', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../services/accountsData')>(),
  saveAccount: vi.fn(),
}));

const seeded = [queryKeys.review.items(), queryKeys.usd.totals(), queryKeys.accounts.list(), queryKeys.ref.accounts(), queryKeys.ref.tags(), queryKeys.merchants.list(), queryKeys.transactions.hidden(), queryKeys.overview.trend()];

/** A client with one cached entry per key; the mutation then reports which of them it marked stale. */
function setup() {
  const client = new QueryClient();
  seeded.forEach((k) => client.setQueryData(k, []));
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useSaveAccount(), { wrapper });
  const stale = () => seeded.filter((k) => client.getQueryState(k)?.isInvalidated).map((k) => k.join('/'));
  return { result, stale };
}

const SAVE = { id: 'BANKA:1', label: 'Renamed', add: [], del: [] };

test('a save refreshes only the accounts list and the account reference', async () => {
  // Arrange
  vi.mocked(saveAccount).mockResolvedValue();
  const { result, stale } = setup();

  // Act
  await act(() => result.current.mutateAsync(SAVE));

  // Assert
  expect(stale()).toEqual(['accounts/list', 'ref/accounts']);
});

test('a failed save still refreshes the same keys, because part of it may have been written', async () => {
  // Arrange
  vi.mocked(saveAccount).mockRejectedValue(new Error('boom'));
  const { result, stale } = setup();

  // Act
  await act(() => result.current.mutateAsync(SAVE).catch(() => undefined));

  // Assert
  expect(stale()).toEqual(['accounts/list', 'ref/accounts']);
});

test('changing an account tag also refreshes the spend views', async () => {
  // Arrange
  vi.mocked(saveAccount).mockResolvedValue();
  const { result, stale } = setup();

  // Act
  await act(() => result.current.mutateAsync({ ...SAVE, add: ['trip'] }));

  // Assert
  expect(stale()).toEqual(['review/items', 'usd/totals', 'accounts/list', 'ref/accounts', 'merchants/list', 'transactions/hidden', 'overview/trend']);
});

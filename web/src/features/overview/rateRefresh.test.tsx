import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { saveDefaultCurrency, saveRate } from '../../services/settingsApi';
import { queryKeys } from '../../services/queryKeys';
import { useDefaultCurrency, useSaveRate } from '../settings/useSettingsMutations';

vi.mock('../../services/settingsApi', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../services/settingsApi')>(),
  saveDefaultCurrency: vi.fn(),
  saveRate: vi.fn(),
}));

const seeded = [
  queryKeys.ref.settings(), queryKeys.ref.rates(), queryKeys.settings.fxRates(), queryKeys.usd.all,
  queryKeys.overview.kpis('2026-02'), queryKeys.overview.trend(), queryKeys.overview.regretMonth('2026-02'),
  queryKeys.transactions.hidden(), queryKeys.review.items(), queryKeys.subscriptions.list(),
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

test('a rate update refreshes rates, USD and all overview cards, nothing else', async () => {
  // Arrange
  vi.mocked(saveRate).mockResolvedValue();
  const { result, stale } = setup(useSaveRate);

  // Act
  await act(() => result.current.mutateAsync({ month: '2026-02', rate: 50, exists: true }));

  // Assert
  expect(stale()).toEqual(['ref/rates', 'settings/fxRates', 'usd', 'overview/kpis/2026-02', 'overview/trend', 'overview/regret/2026-02']);
});

test('a currency change refreshes only the settings row, no overview card', async () => {
  // Arrange
  vi.mocked(saveDefaultCurrency).mockResolvedValue();
  const { result, stale } = setup(useDefaultCurrency);

  // Act
  await act(() => result.current.mutateAsync('USD'));

  // Assert
  expect(stale()).toEqual(['ref/settings']);
});

import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { usePayCard, useSoonCard } from './hooks';

const mocks = vi.hoisted(() => ({ fetchRates: vi.fn(), fetchMerchantMeta: vi.fn() }));
vi.mock('../../services/referenceData', () => ({
  fetchMerchants: vi.fn(() => Promise.resolve([])), fetchRates: mocks.fetchRates,
  fetchCategories: vi.fn(), fetchTags: vi.fn(), fetchSettings: vi.fn(),
}));
vi.mock('../../services/subscriptionsData', () => ({
  fetchSubscriptions: vi.fn(() => Promise.resolve([])), fetchLinks: vi.fn(() => Promise.resolve([])), fetchLinkedCharges: vi.fn(() => Promise.resolve([])),
  fetchMerchantMeta: mocks.fetchMerchantMeta, fetchChargeDates: vi.fn(), fetchLatestBankSms: vi.fn(),
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
);

describe('per-card subscription hooks', () => {
  beforeEach(() => {
    mocks.fetchRates.mockResolvedValue([]);
    mocks.fetchMerchantMeta.mockResolvedValue([]);
  });

  test('a failing rates query errors the pay card', async () => {
    // Arrange
    mocks.fetchRates.mockRejectedValue(new Error('rates down'));
    // Act
    const { result } = renderHook(() => usePayCard(), { wrapper });
    // Assert
    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  test('a failing rates query leaves the soon card ready', async () => {
    // Arrange
    mocks.fetchRates.mockRejectedValue(new Error('rates down'));
    // Act
    const { result } = renderHook(() => useSoonCard(), { wrapper });
    // Assert
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  test('a failing merchant-meta query leaves the pay card ready', async () => {
    // Arrange
    mocks.fetchMerchantMeta.mockRejectedValue(new Error('meta down'));
    // Act
    const { result } = renderHook(() => usePayCard(), { wrapper });
    // Assert
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });
});

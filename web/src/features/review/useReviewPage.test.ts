import { renderHook } from '@testing-library/react';
import { useReviewPage } from './useReviewPage';

vi.mock('./hooks', () => ({
  useReviewItems: () => ({ data: [], isPending: false, isError: false, refetch: vi.fn() }),
  useAssign: () => ({ isPending: false }),
  useUnreviewed: () => ({ data: { rows: [{ id: 'tx-1' }] } }),
}));
vi.mock('./missingHooks', () => ({ useMissingGroups: () => ({ data: [] }), useAmountSuggestions: () => ({ data: [] }) }));
vi.mock('../reference/hooks', () => ({
  useCategories: () => ({ data: [], isPending: false, isError: false, refetch: vi.fn() }),
  useMerchants: () => ({ data: [], isPending: false, isError: false, refetch: vi.fn() }),
}));

test('Review is not all-clear while unreviewed rows remain', () => {
  // Arrange / Act
  const { result } = renderHook(() => useReviewPage());
  // Assert
  expect(result.current.allClear).toBe(false);
});

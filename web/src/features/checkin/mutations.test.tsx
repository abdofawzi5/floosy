import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { queryKeys } from '../../services/queryKeys';
import type { CheckinRow } from '../../services/checkinCard';
import { useCardSave, useFinishCheckin } from './hooks';

const patch = { category_id: 'food', category_override: 'food', tag_ids: [], inherited_tag_ids: [], worth_it: null };
vi.mock('../../services/checkinService', () => ({
  updateTransaction: vi.fn(() => Promise.resolve(patch)),
  writeTag: vi.fn(() => Promise.resolve(patch)),
  saveCheckin: vi.fn(() => Promise.resolve()),
  fetchWeekRows: vi.fn(), fetchDoneWeeks: vi.fn(), fetchRegret: vi.fn(),
}));

const WEEK = '2026-11-21';
const row = (id: string): CheckinRow => ({ id, occurred_at: '2026-11-22T10:00:00Z', kind: 'charge', currency: 'EGP', amount: 10, amount_egp: 10, merchant_id: null, description: 'Sample', category_id: 'uncategorised', category_override: null, tag_ids: [], inherited_tag_ids: [], worth_it: null });

function setup() {
  const qc = new QueryClient();
  qc.setQueryData(queryKeys.checkin.week(WEEK), [row('a'), row('b')]);
  const spy = vi.spyOn(qc, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  return { qc, spy, wrapper };
}

describe('a card save', () => {
  test('marks only transactions, overview, report and review stale', async () => {
    // Arrange
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => useCardSave(WEEK), { wrapper });
    // Act
    await act(() => result.current.mutateAsync({ id: 'a', fields: { category_override: 'food' } }));
    // Assert
    expect(spy.mock.calls.map(([f]) => f?.queryKey)).toEqual([queryKeys.transactions.all, queryKeys.overview.all, queryKeys.report.all, queryKeys.review.all]);
  });

  test('patches the saved row in the cached week and leaves the other row alone', async () => {
    // Arrange
    const { qc, wrapper } = setup();
    const { result } = renderHook(() => useCardSave(WEEK), { wrapper });
    // Act
    await act(() => result.current.mutateAsync({ id: 'a', fields: { category_override: 'food' } }));
    // Assert
    expect(qc.getQueryData<CheckinRow[]>(queryKeys.checkin.week(WEEK))?.map((r) => r.category_override)).toEqual(['food', null]);
  });
});

describe('Finish', () => {
  test('refreshes only the done list and the Overview prompt', async () => {
    // Arrange
    const { spy, wrapper } = setup();
    const { result } = renderHook(() => useFinishCheckin(WEEK), { wrapper });
    // Act
    await act(() => result.current.mutateAsync({ reviewed: 2, changed: 1 }));
    // Assert
    await waitFor(() => expect(spy.mock.calls.map(([f]) => f?.queryKey)).toEqual([queryKeys.checkin.done(), queryKeys.checkin.prompt(WEEK)]));
  });

  test('does not refetch the frozen week rows', async () => {
    // Arrange
    const { qc, wrapper } = setup();
    const { result } = renderHook(() => useFinishCheckin(WEEK), { wrapper });
    // Act
    await act(() => result.current.mutateAsync({ reviewed: 2, changed: 1 }));
    // Assert
    expect(qc.getQueryState(queryKeys.checkin.week(WEEK))?.isInvalidated).toBe(false);
  });
});

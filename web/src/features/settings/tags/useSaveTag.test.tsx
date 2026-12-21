import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { queryKeys } from '../../../services/queryKeys';
import { saveTag } from '../../../services/tagsApi';
import { useSaveTag } from './useTagsMutations';

vi.mock('../../../services/tagsApi', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../../services/tagsApi')>(),
  saveTag: vi.fn(),
  saveRange: vi.fn(),
}));

const seeded = [queryKeys.ref.tags(), queryKeys.settings.tagRanges(), queryKeys.transactions.hidden(), queryKeys.overview.trend(), queryKeys.report.all, queryKeys.review.items()];

/** A client with one cached entry per key; the save then reports which of them it marked stale. */
function setup() {
  const client = new QueryClient();
  seeded.forEach((k) => client.setQueryData(k, []));
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useSaveTag(), { wrapper });
  const stale = () => seeded.filter((k) => client.getQueryState(k)?.isInvalidated).map((k) => k.join('/'));
  return { result, stale };
}

const SAVE = { id: 't1', fields: { name: 'Sample', name_ar: 'عينة', color: 1, color_hex: null }, range: null, onTagId: () => undefined };

test('a plain rename refreshes only the tags and their ranges', async () => {
  // Arrange
  vi.mocked(saveTag).mockResolvedValue('t1');
  const { result, stale } = setup();

  // Act
  await act(() => result.current.mutateAsync({ ...SAVE, rangeChanged: false }));

  // Assert
  expect(stale()).toEqual(['ref/tags', 'settings/tagRanges']);
});

test('changed dates also refresh every spending view', async () => {
  // Arrange
  vi.mocked(saveTag).mockResolvedValue('t1');
  const { result, stale } = setup();

  // Act
  await act(() => result.current.mutateAsync({ ...SAVE, rangeChanged: true }));

  // Assert
  expect(stale()).toEqual(seeded.map((k) => k.join('/')));
});

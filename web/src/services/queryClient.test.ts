import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { invalidateKeys } from './queryClient';

describe('invalidateKeys', () => {
  it('invalidates every key', async () => {
    const qc = new QueryClient();
    const spy = vi.spyOn(qc, 'invalidateQueries');
    await invalidateKeys(qc, [['a'], ['b', 1]]);
    expect(spy.mock.calls.map(([f]) => f?.queryKey)).toEqual([['a'], ['b', 1]]);
  });
});

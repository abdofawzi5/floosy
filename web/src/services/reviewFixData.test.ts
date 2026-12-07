import { fetchAutoChargeIds } from './reviewFixData';

const chain = vi.hoisted(() => ({ calls: [] as [string, unknown[]][] }));
vi.mock('./supabase', () => {
  const q: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'is']) q[m] = (...a: unknown[]) => { chain.calls.push([m, a]); return q; };
  q.then = (ok: (v: unknown) => unknown) => ok({ data: [{ id: 't1' }, { id: null }, { id: 't2' }], error: null });
  return { db: { from: () => q } };
});

test('only the merchant\'s automatic, unlinked charges are asked for, and rows without an id are dropped', async () => {
  // Arrange / Act
  const ids = await fetchAutoChargeIds('m-1');
  // Assert
  expect([ids, chain.calls.map(([m, a]) => `${m}:${a.join(',')}`)]).toEqual([
    ['t1', 't2'],
    ['select:id', 'eq:kind,charge', 'eq:merchant_id,m-1', 'eq:subscription_link_source,auto', 'is:subscription_link_id,'],
  ]);
});

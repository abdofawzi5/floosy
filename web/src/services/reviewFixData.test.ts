import { fetchAutoChargeIds, relinkCharges } from './reviewFixData';

const chain = vi.hoisted(() => ({ calls: [] as [string, unknown[]][] }));
vi.mock('./supabase', () => {
  const q: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'is']) q[m] = (...a: unknown[]) => { chain.calls.push([m, a]); return q; };
  q.then = (ok: (v: unknown) => unknown) => ok({ data: [{ id: 't1' }, { id: null }, { id: 't2' }], error: null });
  const rpc = (...a: unknown[]) => { chain.calls.push(['rpc', a]); return Promise.resolve({ data: 2, error: null }); };
  return { db: { from: () => q, rpc } };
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

test('relinking calls the relink_charges RPC with the ids and link, and returns its count', async () => {
  // Arrange
  chain.calls.length = 0;
  // Act
  const n = await relinkCharges({ ids: ['t1', 't2'], linkId: 7 });
  // Assert
  expect([n, chain.calls]).toEqual([2, [['rpc', ['relink_charges', { p_ids: ['t1', 't2'], p_link: 7 }]]]]);
});

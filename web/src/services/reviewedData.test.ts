import { fetchUnreviewed } from './reviewData';
import { setReviewed } from './txDetailData';

const calls: Array<[string, ...unknown[]]> = [];
vi.mock('./supabase', () => {
  const chain: Record<string, unknown> = {};
  const rec = (n: string) => (...a: unknown[]) => { calls.push([n, ...a]); return chain; };
  for (const n of ['from', 'select', 'update', 'eq', 'order', 'limit']) chain[n] = rec(n);
  chain.then = (ok: (v: unknown) => unknown) => ok({ data: [{ id: 'manual:abc' }], error: null, count: 1 });
  return { db: chain };
});

beforeEach(() => { calls.length = 0; });

test('setReviewed keeps the colon in a manual id', async () => {
  // Arrange + Act
  await setReviewed({ id: 'manual:abc', reviewed: true });
  // Assert
  expect(calls).toContainEqual(['eq', 'id', 'manual:abc']);
});

test('unreviewed query filters reviewed = false', async () => {
  // Arrange + Act
  await fetchUnreviewed();
  // Assert
  expect(calls).toContainEqual(['eq', 'reviewed', false]);
});

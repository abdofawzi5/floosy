import { db } from './supabase';
import { deleteTransaction } from './txDetailData';

vi.mock('./supabase', () => ({ db: { from: vi.fn() } }));

// A chain that answers every filter call and resolves to `result` when awaited.
const chain = (result: unknown) => {
  const c: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'delete']) c[m] = vi.fn(() => c);
  c.maybeSingle = vi.fn(() => Promise.resolve(result));
  c.then = (ok: (v: unknown) => unknown) => Promise.resolve(result).then(ok);
  return c;
};

const setup = (rec: unknown, tags: unknown) => {
  const del = chain({ data: [{ id: 'r1' }], error: null });
  vi.mocked(db.from).mockImplementation(((t: string) => (t === 'transaction_tags' ? chain(tags) : t === 'transactions' ? { select: () => chain(rec), delete: () => del } : null)) as never);
  return del;
};

test('a failed backup read stops the delete', async () => {
  // Arrange
  const del = setup({ data: null, error: { message: 'boom' } }, { data: [], error: null });

  // Act
  await deleteTransaction('r1').catch(() => undefined);

  // Assert
  expect(del.eq).not.toHaveBeenCalled();
});

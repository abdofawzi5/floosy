import { db } from './supabase';
import { deleteTransaction, setTagExclusion } from './txDetailData';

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

describe('setTagExclusion', () => {
  const exclusions = (result: unknown) => {
    const c = chain(result);
    c.insert = vi.fn(() => c);
    vi.mocked(db.from).mockReturnValue(c as never);
    return c;
  };
  const ok = { data: [{ tag_id: 't1' }], error: null };

  it('excluded true inserts one exclusion row', async () => {
    // Arrange
    const c = exclusions(ok);
    // Act
    await setTagExclusion({ id: 'tx-1', tagId: 't1', excluded: true });
    // Assert
    expect(c.insert).toHaveBeenCalledWith({ transaction_id: 'tx-1', tag_id: 't1' });
  });

  it('excluded true does not delete', async () => {
    // Arrange
    const c = exclusions(ok);
    // Act
    await setTagExclusion({ id: 'tx-1', tagId: 't1', excluded: true });
    // Assert
    expect(c.delete).not.toHaveBeenCalled();
  });

  it('excluded false deletes the row for that transaction and tag', async () => {
    // Arrange
    const c = exclusions(ok);
    // Act
    await setTagExclusion({ id: 'tx-1', tagId: 't1', excluded: false });
    // Assert
    expect(c.eq).toHaveBeenNthCalledWith(2, 'tag_id', 't1');
  });

  it('excluded false does not insert', async () => {
    // Arrange
    const c = exclusions(ok);
    // Act
    await setTagExclusion({ id: 'tx-1', tagId: 't1', excluded: false });
    // Assert
    expect(c.insert).not.toHaveBeenCalled();
  });

  it('writes to transaction_tag_exclusions', async () => {
    // Arrange
    exclusions(ok);
    // Act
    await setTagExclusion({ id: 'tx-1', tagId: 't1', excluded: true });
    // Assert
    expect(db.from).toHaveBeenCalledWith('transaction_tag_exclusions');
  });

  it('throws when no row changed on delete', async () => {
    // Arrange
    exclusions({ data: [], error: null });
    // Act
    const run = setTagExclusion({ id: 'tx-1', tagId: 't1', excluded: false });
    // Assert
    await expect(run).rejects.toThrow('No row changed.');
  });

  it('throws when no row changed on insert', async () => {
    // Arrange
    exclusions({ data: [], error: null });
    // Act
    const run = setTagExclusion({ id: 'tx-1', tagId: 't1', excluded: true });
    // Assert
    await expect(run).rejects.toThrow('No row changed.');
  });
});

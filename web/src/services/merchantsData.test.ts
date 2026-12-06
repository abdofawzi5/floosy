import { db } from './supabase';
import { mergeMerchants } from './merchantsData';

vi.mock('./supabase', () => ({ db: { rpc: vi.fn() } }));

test('a merge calls the merge_merchants function with the kept and merged ids', async () => {
  // Arrange
  vi.mocked(db.rpc).mockResolvedValue({ data: { moved_tx: 2 }, error: null } as never);

  // Act
  await mergeMerchants({ keep: 'm1', merge: ['m2', 'm3'] });

  // Assert
  expect(db.rpc).toHaveBeenCalledWith('merge_merchants', { keep: 'm1', merge: ['m2', 'm3'] });
});

test('a merge returns how many transactions moved', async () => {
  // Arrange
  vi.mocked(db.rpc).mockResolvedValue({ data: { moved_tx: 7 }, error: null } as never);

  // Act
  const moved = await mergeMerchants({ keep: 'm1', merge: ['m2'] });

  // Assert
  expect(moved).toBe(7);
});

test('a merge answer without a count returns null', async () => {
  // Arrange
  vi.mocked(db.rpc).mockResolvedValue({ data: null, error: null } as never);

  // Act
  const moved = await mergeMerchants({ keep: 'm1', merge: ['m2'] });

  // Assert
  expect(moved).toBeNull();
});

test('a merge error rejects with its message', async () => {
  // Arrange
  vi.mocked(db.rpc).mockResolvedValue({ data: null, error: { message: 'owner only' } } as never);

  // Act
  const run = mergeMerchants({ keep: 'm1', merge: ['m2'] });

  // Assert
  await expect(run).rejects.toThrow('owner only');
});

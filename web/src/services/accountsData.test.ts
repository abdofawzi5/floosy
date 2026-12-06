import { db } from './supabase';
import { fetchAccounts, saveAccount } from './accountsData';

vi.mock('./supabase', () => ({ db: { from: vi.fn() } }));

type Call = string;
/** A fake query builder that logs each call and resolves with `error` on the table named in `failOn`. */
function fakeDb(calls: Call[], opts: { rows?: unknown[]; failOn?: string } = {}) {
  vi.mocked(db.from).mockImplementation(((table: string) => {
    const result = { data: opts.rows ?? null, error: opts.failOn === table ? { message: 'no' } : null };
    const chain: Record<string, unknown> = {
      then: (ok: (v: unknown) => unknown) => Promise.resolve(result).then(ok),
    };
    for (const op of ['select', 'update', 'insert', 'delete', 'eq']) {
      chain[op] = (...args: unknown[]) => { calls.push(`${table}.${op}(${args.map((a) => JSON.stringify(a)).join(',')})`); return chain; };
    }
    return chain;
  }) as never);
}

test('the list drops rows that have no id', async () => {
  // Arrange
  fakeDb([], { rows: [{ id: 'cash' }, { id: null }] });

  // Act
  const list = await fetchAccounts();

  // Assert
  expect(list).toEqual([{ id: 'cash' }]);
});

test('a rename writes only the label of that account', async () => {
  // Arrange
  const calls: Call[] = [];
  fakeDb(calls);

  // Act
  await saveAccount({ id: 'a1', label: 'Everyday', add: [], del: [] });

  // Assert
  expect(calls).toEqual(['accounts.update({"label":"Everyday"})', 'accounts.eq("id","a1")']);
});

test('an unchanged label sends no update', async () => {
  // Arrange
  const calls: Call[] = [];
  fakeDb(calls);

  // Act
  await saveAccount({ id: 'a1', add: [], del: [] });

  // Assert
  expect(calls).toEqual([]);
});

test('a label of null clears the name', async () => {
  // Arrange
  const calls: Call[] = [];
  fakeDb(calls);

  // Act
  await saveAccount({ id: 'a1', label: null, add: [], del: [] });

  // Assert
  expect(calls[0]).toBe('accounts.update({"label":null})');
});

test('added tags are inserted in one call', async () => {
  // Arrange
  const calls: Call[] = [];
  fakeDb(calls);

  // Act
  await saveAccount({ id: 'a1', add: ['t1', 't2'], del: [] });

  // Assert
  expect(calls).toEqual(['account_tags.insert([{"account_id":"a1","tag_id":"t1"},{"account_id":"a1","tag_id":"t2"}])']);
});

test('removed tags are deleted one by one for that account', async () => {
  // Arrange
  const calls: Call[] = [];
  fakeDb(calls);

  // Act
  await saveAccount({ id: 'a1', add: [], del: ['t1'] });

  // Assert
  expect(calls).toEqual(['account_tags.delete()', 'account_tags.eq("account_id","a1")', 'account_tags.eq("tag_id","t1")']);
});

test('a failed label write stops before any tag is touched', async () => {
  // Arrange
  const calls: Call[] = [];
  fakeDb(calls, { failOn: 'accounts' });

  // Act
  const run = saveAccount({ id: 'a1', label: 'X', add: ['t1'], del: [] }).catch(() => undefined);
  await run;

  // Assert
  expect(calls.some((c) => c.startsWith('account_tags'))).toBe(false);
});

test('a failed write rejects with the database message', async () => {
  // Arrange
  fakeDb([], { failOn: 'accounts' });

  // Act
  const run = saveAccount({ id: 'a1', label: 'X', add: [], del: [] });

  // Assert
  await expect(run).rejects.toThrow('no');
});

import { afterEach } from 'vitest';
import { DOMAIN, findBrands, searchQuery } from './brandSearch';

afterEach(() => { vi.unstubAllGlobals(); });

const reply = (status: number, data: unknown) => vi.fn(() => Promise.resolve({ status, ok: status >= 200 && status < 300, json: async () => data }));
const stub = (impl: ReturnType<typeof vi.fn>) => { vi.stubGlobal('fetch', impl); return impl; };
const noFetch = () => stub(vi.fn(() => { throw new Error('fetch must not be called'); }));

test.each([
  ['trailing digit token dropped', 'Demo Music 1234', 'Demo Music'],
  ['all trailing digit tokens dropped, inner kept', 'Demo 12 Music 34 5', 'Demo 12 Music'],
  ['only digit tokens: trimmed text', '1234 5678', '1234 5678'],
  ['blank', '   ', ''],
  ['empty', '', ''],
  ['Arabic', '  تطبيق تجريبي 99 ', 'تطبيق تجريبي'],
])('searchQuery: %s', (_name, input, expected) => {
  // Arrange
  // (input from the table)

  // Act
  const result = searchQuery(input);

  // Assert
  expect(result).toBe(expected);
});

test.each([[null], [undefined]])('searchQuery(%s) is empty', (input) => {
  // Arrange
  // (input from the table)

  // Act
  const result = searchQuery(input);

  // Assert
  expect(result).toBe('');
});

test('searchQuery caps a long name at 80', () => {
  // Arrange
  const name = 'a'.repeat(200);

  // Act
  const result = searchQuery(name);

  // Assert
  expect(result).toHaveLength(80);
});

test('searchQuery caps after dropping the digit token', () => {
  // Arrange
  const name = `${'a'.repeat(100)} 12`;

  // Act
  const result = searchQuery(name);

  // Assert
  expect(result).toHaveLength(80);
});

test.each([
  ['demo.example.com', true],
  ['a-b.example.co', true],
  ['not a domain', false],
  ['https://x.com', false],
  ['nodot', false],
  ['-bad.example.com', false],
])('DOMAIN matches %j: %s', (d, expected) => {
  // Arrange
  // (domain from the table)

  // Act
  const result = DOMAIN.test(d);

  // Assert
  expect(result).toBe(expected);
});

test('findBrands: empty client ID is off and never fetches', async () => {
  // Arrange
  noFetch();

  // Act
  const result = await findBrands('Demo', '');

  // Assert
  expect(result).toEqual({ error: 'off' });
});

test('findBrands: off does not call fetch', async () => {
  // Arrange
  const f = noFetch();

  // Act
  await findBrands('Demo', '');

  // Assert
  expect(f).not.toHaveBeenCalled();
});

test('findBrands: an empty query gives none', async () => {
  // Arrange
  noFetch();

  // Act
  const result = await findBrands('  ', 'test-client');

  // Assert
  expect(result).toEqual({ error: 'none' });
});

const many = Array.from({ length: 12 }, (_, i) => ({ name: `App ${i}`, domain: `app${i}.example.com`, icon: 'http://x/i.png' }));
const messy = [{ name: 'Demo', domain: 'DEMO.example.com', icon: 'x' }, { name: 'Dup', domain: 'demo.example.com' },
  { name: 'Bad', domain: 'not a domain' }, { name: 'Bad2', domain: 'https://x.com' }, { name: 'NoDom' }, null, ...many];

test('findBrands: caps at 8 results', async () => {
  // Arrange
  stub(reply(200, messy));

  // Act
  const r = await findBrands('Demo', 'test-client');

  // Assert
  expect('results' in r && r.results.length).toBe(8);
});

test('findBrands: lower-cases the domain and keeps only name and domain', async () => {
  // Arrange
  stub(reply(200, messy));

  // Act
  const r = await findBrands('Demo', 'test-client');

  // Assert
  expect('results' in r && r.results[0]).toEqual({ name: 'Demo', domain: 'demo.example.com' });
});

test('findBrands: drops duplicate and invalid domains', async () => {
  // Arrange
  stub(reply(200, messy));

  // Act
  const r = await findBrands('Demo', 'test-client');

  // Assert
  expect('results' in r && new Set(r.results.map((x) => x.domain)).size).toBe(8);
});

test('findBrands: uses the domain as the name when the name is not a string', async () => {
  // Arrange
  stub(reply(200, [{ name: 42, domain: 'demo.example.com' }]));

  // Act
  const r = await findBrands('Demo', 'test-client');

  // Assert
  expect('results' in r && r.results[0]).toEqual({ name: 'demo.example.com', domain: 'demo.example.com' });
});

test('findBrands: URL-encodes the query and passes the client ID', async () => {
  // Arrange
  const f = stub(reply(200, many));

  // Act
  await findBrands('Demo & Co/? 99', 'test-client');

  // Assert
  expect(f.mock.calls[0]?.[0]).toBe('https://api.brandfetch.io/v2/search/Demo%20%26%20Co%2F%3F?c=test-client');
});

test('findBrands: sends no credentials and no referrer', async () => {
  // Arrange
  const f = stub(reply(200, many));

  // Act
  await findBrands('Demo', 'test-client');

  // Assert
  expect(f.mock.calls[0]?.[1]).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', signal: expect.any(AbortSignal) });
});

// jsdom's DOMException is not an Error, so the test uses a plain Error with the same name.
const named = (name: string) => Object.assign(new Error('x'), { name });
const asyncReject = (e: unknown) => vi.fn(() => Promise.reject(e));

test.each([
  ['empty array', reply(200, []), 'none'],
  ['not an array', reply(200, { not: 'array' }), 'none'],
  ['only invalid domains', reply(200, [{ name: 'x', domain: 'bad' }]), 'none'],
  ['429', reply(429, null), 'rate'],
  ['500', reply(500, null), 'network'],
  ['offline', asyncReject(new TypeError('offline')), 'network'],
  ['AbortError', asyncReject(named('AbortError')), 'timeout'],
  ['TimeoutError', asyncReject(named('TimeoutError')), 'timeout'],
  ['bad JSON', vi.fn(() => Promise.resolve({ status: 200, ok: true, json: async () => { throw new SyntaxError('bad json'); } })), 'network'],
])('findBrands error mapping: %s', async (_name, impl, error) => {
  // Arrange
  stub(impl);

  // Act
  const result = await findBrands('Demo', 'test-client');

  // Assert
  expect(result).toEqual({ error });
});

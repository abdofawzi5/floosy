import { readFileSync } from 'node:fs';
import { afterEach, vi } from 'vitest';
import middleware from '../../middleware';
import { buildCsp, SECURITY_HEADERS } from './csp';

afterEach(() => vi.unstubAllGlobals());

function stubUpstream(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

test('middleware success response carries the security headers', async () => {
  // Arrange
  stubUpstream(new Response('<html></html>'));

  // Act
  const res = await middleware(new Request('https://x.test/'));

  // Assert
  expect(Object.fromEntries(Object.keys(SECURITY_HEADERS).map((k) => [k, res.headers.get(k)]))).toEqual(SECURITY_HEADERS);
});

test('middleware 502 response carries the security headers', async () => {
  // Arrange
  stubUpstream(new Response('nope', { status: 404 }));

  // Act
  const res = await middleware(new Request('https://x.test/'));

  // Assert
  expect(Object.fromEntries(Object.keys(SECURITY_HEADERS).map((k) => [k, res.headers.get(k)]))).toEqual(SECURITY_HEADERS);
});

test('middleware upstream fetch sends x-floosy-raw', async () => {
  // Arrange
  stubUpstream(new Response('<html></html>'));

  // Act
  await middleware(new Request('https://x.test/'));

  // Assert
  expect(vi.mocked(fetch).mock.calls[0]?.[1]?.headers).toMatchObject({ 'x-floosy-raw': '1' });
});

test('vercel.json /index.html CSP equals buildCsp(undefined)', () => {
  // Arrange
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const rule = config.headers.find((h: { source: string }) => h.source === '/index.html');

  // Act
  const value = rule.headers.find((h: { key: string }) => h.key === 'Content-Security-Policy').value;

  // Assert
  expect(value).toBe(buildCsp(undefined));
});

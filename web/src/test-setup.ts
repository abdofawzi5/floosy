import '@testing-library/jest-dom/vitest';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// jsdom has no matchMedia; the theme provider reads the OS colour scheme through it.
window.matchMedia ??= (query: string) => ({
  matches: false, media: query, onchange: null,
  addEventListener: () => undefined, removeEventListener: () => undefined,
  addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => false,
});

// The icon library is fetched as an asset; serve it from disk in tests.
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) =>
  String(input).includes('icons.json')
    ? new Response(await readFile(resolve(process.cwd(), 'vendor/lucide/icons.json'), 'utf8'))
    : realFetch(input, init)) as typeof fetch;

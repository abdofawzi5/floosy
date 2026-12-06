import type { Page } from '@playwright/test';
import { defaultTables, type Tables } from '../fixtures/tables';

// Same key the app derives from its project URL (src/services/supabase.ts STORAGE_KEY).
const STORAGE_KEY = 'sb-samakrgrdarewmzlondm-auth-token';
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');

/** A made-up session that never expires during a test; supabase-js reads it from localStorage and calls nothing. */
const fakeSession = () => {
  const exp = Math.floor(Date.now() / 1000) + 3600 * 24;
  const user = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'someone@example.com' };
  return {
    access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, exp, role: 'authenticated' })}.fake`,
    refresh_token: 'fake-refresh', token_type: 'bearer', expires_in: 3600 * 24, expires_at: exp, user,
  };
};

/** Answers every Supabase REST and Auth call locally. Unknown tables are empty. No request leaves the browser. */
export async function mockSupabase(page: Page, tables: Tables = {}) {
  const rows = { ...defaultTables, ...tables };
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  await page.route('**/rest/v1/**', (route) => {
    const table = new URL(route.request().url()).pathname.split('/').pop() ?? '';
    return route.fulfill({ status: 200, headers: cors, json: rows[table] ?? [] });
  });
  await page.route('**/auth/v1/logout**', (route) => route.fulfill({ status: 204, headers: cors }));
}

/** Seeds the fake session before the app starts. */
export const signIn = (page: Page) =>
  page.addInitScript(({ key, session }) => localStorage.setItem(key, session), { key: STORAGE_KEY, session: JSON.stringify(fakeSession()) });

/** Signed-in app at `hash` (default: none), with Supabase mocked. Screen tests start here. */
export async function openSignedIn(page: Page, { tables, hash = '' }: { tables?: Tables; hash?: string } = {}) {
  await mockSupabase(page, tables);
  await signIn(page);
  await page.goto(`/next.html${hash}`);
}

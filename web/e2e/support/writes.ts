import type { Page } from '@playwright/test';

export type Write = { method: string; table: string; body: unknown };

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

/**
 * Sits on top of mockSupabase (register it after openSignedIn): records every write and every read per table,
 * answers writes locally, and lets reads fall through to the mock. `onWrite` can change the rows the mock serves.
 */
export async function watchWrites(page: Page, { onWrite = () => {}, rpcReply = {} }: { onWrite?: (w: Write) => void; rpcReply?: unknown } = {}) {
  const writes: Write[] = [];
  const reads: Record<string, number> = {};
  await page.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const table = new URL(req.url()).pathname.split('/').pop() ?? '';
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (req.method() === 'GET') {
      reads[table] = (reads[table] ?? 0) + 1;
      return route.fallback();
    }
    const write = { method: req.method(), table, body: req.postDataJSON() as unknown };
    writes.push(write);
    onWrite(write);
    // A write that asks for rows back (`select=`) gets one row, as PostgREST would for a matched row.
    if (req.url().includes('select=')) return route.fulfill({ status: 200, headers: cors, json: [{ id: 'x' }] });
    if (table === 'merge_merchants') return route.fulfill({ status: 200, headers: cors, json: rpcReply });
    // relink_charges returns how many rows it wrote: here, every id it was given.
    if (table === 'relink_charges') return route.fulfill({ status: 200, headers: cors, json: (write.body as { p_ids: string[] }).p_ids.length });
    return route.fulfill({ status: 204, headers: cors });
  });
  return { writes, reads };
}

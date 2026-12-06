// A small in-memory backend for the Transactions flows: reads obey category/id filters, writes change what the next read returns.
// Rows and names are invented.
import type { Page } from '@playwright/test';
import { mockSupabase, signIn } from '../support/app';
import { txAccounts, txCategories, txRows } from './transactions';

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
export const flowCategories = [
  ...txCategories,
  { id: 'fun', name: 'Fun', name_ar: 'ترفيه', icon: 'film', color: 2, color_hex: null, type: 'expense', disabled: false },
];
const flowAccounts = [{ id: 'cash', label: null }, ...txAccounts];

export type Row = Record<string, unknown>;
const eqParam = (url: URL, name: string) => url.searchParams.get(name)?.replace(/^eq\./, '') ?? null;

/** Opens the signed-in app at `hash`; returns the live rows and the writes the app sent. */
export async function openWithBackend(page: Page, hash: string, before?: (rows: Row[]) => Promise<void>) {
  const rows: Row[] = txRows.map((r) => ({ ...r, category_override: null, note: null }));
  const writes: { method: string; body: Row }[] = [];
  await mockSupabase(page, { categories: flowCategories, v_accounts: flowAccounts });
  await page.route('**/rest/v1/v_transactions**', (route) => {
    const url = new URL(route.request().url());
    const cat = eqParam(url, 'category_id'), id = eqParam(url, 'id');
    const found = rows.filter((r) => (!cat || r.category_id === cat) && (!id || r.id === id));
    return route.fulfill({ status: 200, headers: cors, json: id ? found.slice(0, 1) : found });
  });
  await page.route('**/rest/v1/transactions?**', (route) => {
    const req = route.request(), method = req.method();
    if (method === 'GET') return route.fulfill({ status: 200, headers: cors, json: [] });
    const body = (req.postDataJSON() ?? {}) as Row;
    writes.push({ method, body });
    const id = method === 'POST' ? 'tx-new' : eqParam(new URL(req.url()), 'id') ?? '';
    if (method === 'POST') {
      rows.unshift({ ...body, id, occurred_at: new Date().toISOString(), category_id: body.category_override, is_spend: true, rate_pending: false, spend_amount: body.amount, amount_egp: body.amount });
    } else {
      const row = rows.find((r) => r.id === id);
      if (row && 'category_override' in body) {
        const spend = body.category_override !== 'fun'; // stands in for the server recount: pretend Fun is left out of spending
        Object.assign(row, { category_override: body.category_override, category_id: body.category_override ?? 'food', is_spend: spend, spend_amount: spend ? row.amount : 0 });
      }
    }
    return route.fulfill({ status: 200, headers: cors, json: [{ id }] });
  });
  await before?.(rows); // extra routes that read the live rows; registered last so they win
  await signIn(page);
  await page.goto(`/next.html${hash}`);
  return { rows, writes };
}

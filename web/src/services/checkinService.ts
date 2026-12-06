// Check-in data access: the week's spending, finished weeks, one-card writes, the final save, the regret list.
import { db } from './supabase';
import { unwrap, unwrapList } from './referenceData';
import { cairoDay, cardOrder, type WeekWindow } from './checkinCalc';
import { toCheckinRow, toPatch, type CheckinRow, type RowPatch, type TxFields } from './checkinCard';
import { SPEND_KINDS } from './kinds';

const COLS = 'id, occurred_at, kind, currency, amount, amount_egp, merchant_id, description, category_id, category_override, tag_ids, inherited_tag_ids, worth_it';
const PATCH_COLS = 'category_id, category_override, tag_ids, inherited_tag_ids, worth_it';
const DAY = 864e5;

/** The week's spending in card order. The query is wide by a day each side; the Cairo date decides. */
export async function fetchWeekRows(w: WeekWindow): Promise<CheckinRow[]> {
  const lo = new Date(Date.parse(`${w.start}T00:00:00Z`) - DAY).toISOString();
  const hi = new Date(Date.parse(`${w.end}T00:00:00Z`) + 2 * DAY).toISOString();
  const res = await db.from('v_transactions').select(COLS).in('kind', [...SPEND_KINDS]).gte('occurred_at', lo).lt('occurred_at', hi);
  const rows = unwrapList(res).map(toCheckinRow).filter((r): r is CheckinRow => r !== null)
    .filter((r) => { const d = cairoDay(r.occurred_at); return d >= w.start && d <= w.end; });
  return cardOrder(rows);
}

/** week_start of every finished check-in, newest first. */
export async function fetchDoneWeeks(): Promise<string[]> {
  const res = await db.from('checkins').select('week_start').not('done_at', 'is', null).order('week_start', { ascending: false }).limit(60);
  return unwrapList(res).map((r) => r.week_start);
}

async function readPatch(id: string): Promise<RowPatch> {
  const row = unwrap(await db.from('v_transactions').select(PATCH_COLS).eq('id', id).single());
  if (!row) throw new Error('no row');
  return toPatch(row);
}

export async function updateTransaction(id: string, fields: TxFields): Promise<RowPatch> {
  const res = await db.from('transactions').update(fields).eq('id', id).select('id');
  if (!unwrapList(res).length) throw new Error('no row');
  return readPatch(id);
}

export async function writeTag(id: string, tagId: string, on: boolean): Promise<RowPatch> {
  unwrap(on
    ? await db.from('transaction_tags').insert({ transaction_id: id, tag_id: tagId }).select('tag_id')
    : await db.from('transaction_tags').delete().eq('transaction_id', id).eq('tag_id', tagId).select('tag_id'));
  return readPatch(id);
}

/** No upsert: week_start has no update grant. Insert, then update when the row already exists. */
export async function saveCheckin(weekStart: string, reviewed: number, changed: number): Promise<void> {
  const rec = { done_at: new Date().toISOString(), reviewed, changed };
  const ins = await db.from('checkins').insert({ week_start: weekStart, ...rec });
  if (ins.error?.code === '23505') unwrap(await db.from('checkins').update(rec).eq('week_start', weekStart));
  else unwrap(ins);
}

export interface RegretRow { categoryId: string | null; egp: number; count: number }

/** Spending marked not worth it in a month, largest first. */
export async function fetchRegret(month: string): Promise<RegretRow[]> {
  const res = await db.from('v_monthly_regret').select('category_id, regret_egp, tx_count').eq('month', month);
  return unwrapList(res).map((r) => ({ categoryId: r.category_id, egp: Number(r.regret_egp) || 0, count: r.tx_count ?? 0 })).sort((a, b) => b.egp - a.egp);
}

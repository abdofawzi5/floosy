// Server reads and writes of the add/edit transaction dialog. Errors throw.
import { db } from './supabase';
import { unwrap, unwrapList } from './referenceData';
import { tagDiff, type TxFormRow, type TxInsert, type TxUpdate } from './txFormCalc';

const COLS = 'id, source, occurred_at, amount, description, category_override, note, kind, currency, account_id, merchant_id, fx_rate, fx_source, bank_values, hidden';

/** One manual or SMS row with its tag ids. Hidden rows are in the table but not in the views, so this reads the table. */
export async function fetchTxForm(id: string): Promise<TxFormRow> {
  const row = unwrap(await db.from('transactions').select(COLS).eq('id', id).maybeSingle());
  if (!row || !['manual', 'sms'].includes(row.source)) throw new Error('This transaction can’t be changed any more.');
  const tags = unwrapList(await db.from('transaction_tags').select('tag_id').eq('transaction_id', id));
  return { ...row, tag_ids: tags.map((x) => x.tag_id) };
}

/** How many rows a merchant has, for the Rename help line. A failed read gives null: the line is just hidden. */
export async function fetchMerchantTxCount(merchantId: string): Promise<number | null> {
  const { count, error } = await db.from('transactions').select('id', { count: 'exact', head: true }).eq('merchant_id', merchantId);
  return error ? null : count;
}

/** Writes only the difference between the saved and wanted tag ids. */
export async function syncTags(id: string, have: ReadonlySet<string>, want: ReadonlySet<string>): Promise<void> {
  const { add, del } = tagDiff(have, want);
  if (add.length) unwrap(await db.from('transaction_tags').insert(add.map((tag_id) => ({ transaction_id: id, tag_id }))));
  for (const tagId of del) {
    const gone = unwrap(await db.from('transaction_tags').delete().eq('transaction_id', id).eq('tag_id', tagId).select('tag_id'));
    if (!gone?.length) throw new Error('No row changed.');
  }
}

/** The row was saved but its tags were not: retry the tags on `rowId`, whose tags in the database now are `have`. */
export class TagsNotSaved extends Error {
  constructor(readonly rowId: string, readonly have: ReadonlySet<string>) { super('The tags were not saved.'); }
}
/** Saves the row (when it changed) and then its tags. */
export type SaveInput = { id: string | null; insert: TxInsert | null; update: TxUpdate; have: ReadonlySet<string>; want: ReadonlySet<string> };
export async function saveTransaction({ id, insert, update, have, want }: SaveInput): Promise<string> {
  let rowId = id ?? '';
  if (insert || Object.keys(update).length) {
    const saved = insert
      ? unwrap(await db.from('transactions').insert(insert).select('id'))
      : unwrap(await db.from('transactions').update(update).eq('id', rowId).select('id'));
    if (!saved?.[0]) throw new Error('No row changed.');
    rowId = saved[0].id;
  }
  try { await syncTags(rowId, have, want); } catch {
    // Some tag writes may have gone through: read what is saved now, so the retry writes the right difference.
    const now = await fetchTxForm(rowId).then((r) => new Set(r.tag_ids), () => have);
    throw new TagsNotSaved(rowId, now);
  }
  return rowId;
}

/** Hide or unhide a row. A hidden row is in no list or total. */
export async function setHidden({ id, hidden }: { id: string; hidden: boolean }): Promise<void> {
  const rows = unwrap(await db.from('transactions').update({ hidden }).eq('id', id).select('id'));
  if (!rows?.length) throw new Error('No row changed.');
}

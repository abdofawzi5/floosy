// Transaction detail dialog: one read per query key, one write per action. Errors throw.
import { db } from './supabase';
import { unwrap, unwrapList } from './referenceData';
import type { TxUpdate } from './txDetailCalc';
import type { Transaction } from '../types/domain';

export type TxRow = Transaction & { id: string; occurred_at: string };

export async function fetchTxDetail(id: string): Promise<TxRow> {
  const row = unwrap(await db.from('v_transactions').select('*').eq('id', id).maybeSingle());
  if (!row?.id || !row.occurred_at) throw new Error('Transaction not found');
  return { ...row, id: row.id, occurred_at: row.occurred_at };
}

export type TagContext = { accountTags: string[]; categoryTags: { tag_id: string; since: string | null; until: string | null }[] };

/** The tags the row's account and category carry, so inherited tags can say where they came from. */
export async function fetchTagContext(accountId: string | null, categoryId: string | null): Promise<TagContext> {
  const [acc, cat] = await Promise.all([
    accountId ? db.from('account_tags').select('tag_id').eq('account_id', accountId) : Promise.resolve({ data: [], error: null }),
    categoryId ? db.from('category_tags').select('tag_id,since,until').eq('category_id', categoryId) : Promise.resolve({ data: [], error: null }),
  ]);
  return { accountTags: unwrapList(acc).map((x) => x.tag_id), categoryTags: unwrapList(cat) };
}

const changed = (rows: readonly unknown[] | null): void => {
  if (!rows?.length) throw new Error('No row changed.');
};

export async function updateTransaction({ id, rec }: { id: string; rec: TxUpdate }): Promise<void> {
  changed(unwrap(await db.from('transactions').update(rec).eq('id', id).select('id')));
}

export async function setWorthIt({ id, value }: { id: string; value: boolean | null }): Promise<void> {
  changed(unwrap(await db.from('transactions').update({ worth_it: value }).eq('id', id).select('id')));
}

export async function setTransactionTag({ id, tagId, on }: { id: string; tagId: string; on: boolean }): Promise<void> {
  const t = db.from('transaction_tags');
  changed(unwrap(on ? await t.insert({ transaction_id: id, tag_id: tagId }).select('tag_id') : await t.delete().eq('transaction_id', id).eq('tag_id', tagId).select('tag_id')));
}

/** Removes (excluded) or restores one inherited tag on one transaction. */
export async function setTagExclusion({ id, tagId, excluded }: { id: string; tagId: string; excluded: boolean }): Promise<void> {
  const t = db.from('transaction_tag_exclusions');
  changed(unwrap(excluded ? await t.insert({ transaction_id: id, tag_id: tagId }).select('tag_id') : await t.delete().eq('transaction_id', id).eq('tag_id', tagId).select('tag_id')));
}

// Columns the owner may insert on a manual row (grants in migrations 004, 011); an Undo re-creates the row with a new id.
const KEEP = 'source, bank, kind, currency, occurred_at, amount, description, category_override, note, account_id, merchant_id, fx_rate, fx_source';

/** Deletes a manual row. Returns what Undo needs: the row and its tag ids. */
export async function deleteTransaction(id: string) {
  const [rec, tags] = await Promise.all([
    db.from('transactions').select(KEEP).eq('id', id).maybeSingle(),
    db.from('transaction_tags').select('tag_id').eq('transaction_id', id),
  ]);
  // No backup, no delete: Undo needs both reads.
  if (rec.error) throw rec.error;
  if (tags.error) throw tags.error;
  changed(unwrap(await db.from('transactions').delete().eq('id', id).select('id')));
  return { rec: rec.data, tagIds: (tags.data ?? []).map((x) => x.tag_id) };
}

export type Deleted = Awaited<ReturnType<typeof deleteTransaction>>;

/** Undo of a delete. A tag that fails to return is the smaller loss, so it is not an error. */
export async function restoreTransaction({ rec, tagIds }: Deleted): Promise<void> {
  if (!rec) throw new Error('Nothing to restore.');
  const back = unwrap(await db.from('transactions').insert(rec).select('id'));
  const id = back?.[0]?.id;
  if (!id) throw new Error('No row changed.');
  if (tagIds.length) await db.from('transaction_tags').insert(tagIds.map((tag_id) => ({ transaction_id: id, tag_id })));
}

/** Marks one row reviewed or not. The id is used as given: manual ids are `manual:<uuid>`. */
export async function setReviewed({ id, reviewed }: { id: string; reviewed: boolean }): Promise<void> {
  changed(unwrap(await db.from('transactions').update({ reviewed }).eq('id', id).select('id')));
}

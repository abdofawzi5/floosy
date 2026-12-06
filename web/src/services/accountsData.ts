import { db } from './supabase';
import { unwrap, unwrapList } from './referenceData';
import type { Account } from '../types/domain';

// v_accounts lists every id as nullable; a row without an id cannot be edited or opened.
export type AccountItem = Account & { id: string };

export async function fetchAccounts(): Promise<AccountItem[]> {
  const rows = unwrapList(await db.from('v_accounts').select('*'));
  return rows.filter((a): a is AccountItem => a.id != null);
}

export type AccountSave = { id: string; label?: string | null; add: string[]; del: string[] };

// Writes in order and stops at the first error, so a retry sends only what is still different.
export async function saveAccount({ id, label, add, del }: AccountSave): Promise<void> {
  if (label !== undefined) unwrap(await db.from('accounts').update({ label }).eq('id', id));
  if (add.length) unwrap(await db.from('account_tags').insert(add.map((tag_id) => ({ account_id: id, tag_id }))));
  for (const tag_id of del) unwrap(await db.from('account_tags').delete().eq('account_id', id).eq('tag_id', tag_id));
}

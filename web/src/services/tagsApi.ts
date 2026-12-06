import { db } from './supabase';
import { unwrap, unwrapList } from './referenceData';
import type { TagLinks, TagRangeRow } from './tagsCalc';

export type TagFields = { name: string; name_ar: string; color: number; color_hex: string | null };
export type RangeChange = { mineId: string | null; since: string; until: string };

export async function fetchTagLinks(): Promise<TagLinks> {
  const [cat, tx, acc] = await Promise.all([
    db.from('category_tags').select('category_id,tag_id,until'),
    db.from('transaction_tags').select('tag_id'),
    db.from('account_tags').select('tag_id'),
  ]);
  return { categoryLinks: unwrapList(cat), txTags: unwrapList(tx), accTags: unwrapList(acc) };
}

export async function fetchTagRanges(): Promise<TagRangeRow[]> {
  return unwrapList(await db.from('tag_ranges').select('id,tag_id,since,until'));
}

/** Insert (no id) or update. Returns the tag id; throws when no row changed. */
export async function saveTag(id: string | null, fields: TagFields): Promise<string> {
  const rows = unwrap(id ? await db.from('tags').update(fields).eq('id', id).select('id') : await db.from('tags').insert(fields).select('id'));
  const saved = rows?.[0]?.id;
  if (!saved) throw new Error('No row changed.');
  return saved;
}

/** One range per tag: update the existing row, insert when none, delete when `since` is empty. */
export async function saveRange(tagId: string, mineId: string | null, since: string, until: string): Promise<void> {
  const t = db.from('tag_ranges');
  if (!since) {
    if (mineId) unwrap(await t.delete().eq('id', mineId));
    return;
  }
  unwrap(mineId ? await t.update({ since, until }).eq('id', mineId) : await t.insert({ tag_id: tagId, since, until }));
}

export async function setTagDisabled(id: string, disabled: boolean): Promise<void> {
  const rows = unwrap(await db.from('tags').update({ disabled }).eq('id', id).select('id'));
  if (!rows?.length) throw new Error('No row changed.');
}

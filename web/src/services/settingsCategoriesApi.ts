import { db } from './supabase';
import { unwrap, unwrapList } from './referenceData';
import type { Database } from '../types/database';

export type CategoryTagLink = Pick<Database['public']['Tables']['category_tags']['Row'], 'category_id' | 'tag_id' | 'since' | 'until'>;
export type CategoryRecord = Pick<Database['public']['Tables']['categories']['Insert'], 'name' | 'name_ar' | 'icon' | 'color' | 'color_hex' | 'monthly_budget_egp'>;

export async function fetchCategoryTags(): Promise<CategoryTagLink[]> {
  return unwrapList(await db.from('category_tags').select('category_id,tag_id,since,until'));
}

/** How many transactions a tag change would reach. */
export async function fetchCategoryTxCount(categoryId: string): Promise<number> {
  const { count, error } = await db.from('v_transactions').select('id', { count: 'exact', head: true }).eq('category_id', categoryId);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/** Insert (id null) or update; returns the category id. Categories are never deleted. */
export async function saveCategory(id: string | null, rec: CategoryRecord): Promise<string> {
  const rows = unwrap(id
    ? await db.from('categories').update(rec).eq('id', id).select('id')
    : await db.from('categories').insert(rec).select('id'));
  const saved = rows?.[0];
  if (!saved) throw new Error('No row changed.');
  return saved.id;
}

export async function setCategoryDisabled(id: string, disabled: boolean): Promise<void> {
  const rows = unwrap(await db.from('categories').update({ disabled }).eq('id', id).select('id'));
  if (!rows?.length) throw new Error('No row changed.');
}

export async function setCategoryTag(category: string, tag: string, add: boolean, past: boolean): Promise<void> {
  unwrap(await db.rpc('set_category_tag', { p_category: category, p_tag: tag, p_add: add, p_past: past }));
}

/** Tags chosen for a new category: they apply from now on. Returns false when one failed. */
export async function applyNewCategoryTags(category: string, tagIds: readonly string[]): Promise<boolean> {
  for (const tag of tagIds) {
    try { await setCategoryTag(category, tag, true, false); } catch { return false; }
  }
  return true;
}

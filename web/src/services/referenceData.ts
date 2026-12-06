import { db } from './supabase';
import { parseFlags } from './flags';
import type { FlagState } from './flags';
import type { Category, MerchantRef, Rate, Tag } from '../types/domain';

export type AppSettings = { default_currency: string; flags: FlagState };

export const unwrap = <T>({ data, error }: { data: T; error: { message: string } | null }): T => {
  if (error) throw new Error(error.message);
  return data;
};
export const unwrapList = <T>(res: { data: T[] | null; error: { message: string } | null }): T[] => unwrap(res) ?? [];

export const fetchCategories = async (): Promise<Category[]> => unwrapList(await db.from('categories').select('*'));

// Never logo_data: too heavy for every screen.
export const fetchMerchants = async (): Promise<MerchantRef[]> =>
  unwrapList(await db.from('merchants').select('id, display_name, category_id'));

export const fetchTags = async (): Promise<Tag[]> => unwrapList(await db.from('tags').select('*'));

// null = no settings row yet. features is untyped JSON, so it is validated here.
export async function fetchSettings(): Promise<AppSettings | null> {
  const row = unwrap(await db.from('settings').select('*').maybeSingle());
  return row && { default_currency: row.default_currency, flags: parseFlags(row.features) };
}

export const fetchRates = async (): Promise<Rate[]> => unwrapList(await db.from('v_month_rates').select('*'));

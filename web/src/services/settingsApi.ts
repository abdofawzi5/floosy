import { db } from './supabase';
import { fetchSettings, unwrap, unwrapList } from './referenceData';
import { flagPatch } from './settingsCalc';
import type { FlagKey } from './flags';

/** fx_rates source ('api' or 'manual') by 'YYYY-MM'. */
export async function fetchFxSources(): Promise<Map<string, string>> {
  const rows = unwrapList(await db.from('fx_rates').select('month,source').eq('currency', 'USD'));
  return new Map(rows.map((r) => [r.month.slice(0, 7), r.source]));
}

export async function saveDefaultCurrency(currency: string): Promise<void> {
  unwrap(await db.from('settings').update({ default_currency: currency }).eq('id', true));
}

/** Reads the latest settings first so a quick second toggle cannot overwrite the first. */
export async function saveFlag(key: FlagKey, next: boolean): Promise<void> {
  const current = await fetchSettings();
  if (!current) throw new Error('No settings row.');
  unwrap(await db.from('settings').update(flagPatch(current.flags, current.default_currency, key, next)).eq('id', true));
}

/** Insert for a new month, update for an existing one. Source is always 'manual': a hand rate wins over 'api'. */
export async function saveRate(month: string, rate: number, exists: boolean): Promise<void> {
  const day = `${month}-01`;
  unwrap(exists
    ? await db.from('fx_rates').update({ egp_per_unit: rate, source: 'manual' }).eq('currency', 'USD').eq('month', day)
    : await db.from('fx_rates').insert({ currency: 'USD', month: day, egp_per_unit: rate, source: 'manual' }));
}

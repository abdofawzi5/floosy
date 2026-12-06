import { FLAG_KEYS, isOn, type FlagKey, type FlagState } from './flags';
import type { Rate } from '../types/domain';

const RATE_RE = /^\d+(\.\d{1,4})?$/;

/** A rate typed by the owner: above zero, up to 4 decimals. null when invalid. */
export function parseRate(text: string): number | null {
  const v = text.trim();
  return RATE_RE.test(v) && Number(v) > 0 ? Number(v) : null;
}

/** 49.5 stays 49.5: no trailing zeros to re-type. */
export const fmtRate = (n: number): string => String(Number(n));

export type RateRow = {
  month: string;
  kind: 'own' | 'estimate' | 'none';
  rate: number | null;
  /** The earlier month an estimate borrows from. */
  rateMonth: string | null;
  source: string | null;
  /** True when an fx_rates row exists for the month (edit); false means insert. */
  exists: boolean;
};

/** Newest month first. `sources`: fx_rates source by 'YYYY-MM'. */
export function rateRows(rates: readonly Rate[], sources: ReadonlyMap<string, string>): RateRow[] {
  return rates
    .flatMap((r) => (r.month ? [{ ...r, month: r.month }] : []))
    .sort((a, b) => b.month.localeCompare(a.month))
    .map((r) => ({
      month: r.month,
      kind: r.egp_per_usd == null ? 'none' : r.estimated ? 'estimate' : 'own',
      rate: r.egp_per_usd,
      rateMonth: r.rate_month,
      source: sources.get(r.month) ?? null,
      exists: sources.has(r.month),
    }));
}

/** The settings columns to write for one flag change. The whole features object is replaced. Turning usd_view off resets a USD default to EGP. */
export function flagPatch(flags: FlagState, defaultCurrency: string, key: FlagKey, next: boolean) {
  const features: Record<string, boolean> = { ...Object.fromEntries(FLAG_KEYS.filter((k) => isOn(flags, k)).map((k) => [k, true])), [key]: next };
  return key === 'usd_view' && !next && defaultCurrency === 'USD' ? { features, default_currency: 'EGP' } : { features };
}

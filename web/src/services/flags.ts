import type { Json } from '../types/database';

// The only list of feature flags. Keys match valid_features() in migration 012.
export const FLAG_KEYS = [
  'checkin', 'worth_it', 'letter', 'sub_watch', 'cash_check', 'fees',
  'usd_view', 'trip_tags', 'heatmap', 'left_today', 'unusual_spend', 'cash_shortcut',
] as const;
export type FlagKey = (typeof FLAG_KEYS)[number];
export type FlagState = Partial<Record<FlagKey, true>>;

// settings.features is untyped JSON: keep only known keys whose value is exactly true. Everything else is off.
export function parseFlags(features: Json | null | undefined): FlagState {
  const out: FlagState = {};
  if (features === null || typeof features !== 'object' || Array.isArray(features)) return out;
  for (const key of FLAG_KEYS) if (features[key] === true) out[key] = true;
  return out;
}

export const isOn = (flags: FlagState, key: FlagKey): boolean => flags[key] === true;

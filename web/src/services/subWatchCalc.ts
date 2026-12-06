// Pure rules for subscription watch (design: docs/design/subscription-watch/DESIGN.md). No DOM, no fetching.
// subs: rows of `subscriptions`; datesById: {subscription id: ['YYYY-MM-DD', ...]} charge dates; today: 'YYYY-MM-DD'.
import type { Subscription } from '../types/domain';

type WatchSub = Pick<Subscription, 'id' | 'cycle' | 'amount' | 'previous_price' | 'first_charge' | 'last_charge' | 'charges'>;
export type DatesById = Record<string, string[] | undefined>;
export type AlertType = 'price' | 'new' | 'back';
export interface WatchAlert { id: string; type: AlertType; on: string; pct?: number; gapDays?: number; charges?: number }
export type CancelReason = 'price' | 'notWorth' | 'back';
export interface CancelCandidate { id: string; reasons: CancelReason[]; pct?: number; yearlyCost: number }

export const WATCH = { priceDays: 60, newDays: 30, backDays: 30, ruleRiseDays: 365, ruleBackDays: 183, gapCycles: 1.5 };
const MONTHLY_DAYS = 30.4;
const CYCLE_DAYS: Record<string, number> = { Monthly: MONTHLY_DAYS, Yearly: 365 };
const day = (s: string) => Date.parse(`${s}T00:00:00Z`) / 864e5;
const ago = (today: string, d: string) => day(today) - day(d);
const pct = (s: WatchSub) => Math.round((Number(s.amount) - Number(s.previous_price)) / Number(s.previous_price) * 100);

// Last charge that came after a gap of more than 1.5 cycles -> { on, gapDays } or null.
export function returned(dates: string[] | undefined, cycle: string | null): { on: string; gapDays: number } | null {
  const d = [...(dates ?? [])].sort();
  const limit = ((cycle != null ? CYCLE_DAYS[cycle] : undefined) ?? MONTHLY_DAYS) * WATCH.gapCycles;
  for (let i = d.length - 1; i > 0; i--) {
    const on = d[i], prev = d[i - 1];
    if (on === undefined || prev === undefined) continue;
    const gap = day(on) - day(prev);
    if (gap > limit) return { on, gapDays: Math.round(gap) };
  }
  return null;
}

// shortcut: no price-change date column, so the rise is dated by last_charge (the newest, higher price); add a column if exact dates matter.
const rose = (s: WatchSub, within: number, today: string) =>
  s.previous_price != null && Number(s.amount) > Number(s.previous_price) && !!s.last_charge && ago(today, s.last_charge) <= within;

// Newest first, one alert per subscription per type.
export function alerts(subs: WatchSub[], datesById: DatesById | undefined, today: string): WatchAlert[] {
  const out: WatchAlert[] = [];
  for (const s of subs) {
    if (rose(s, WATCH.priceDays, today) && s.last_charge) out.push({ id: s.id, type: 'price', on: s.last_charge, pct: pct(s) });
    if (s.first_charge && Number(s.charges) >= 2 && ago(today, s.first_charge) <= WATCH.newDays) out.push({ id: s.id, type: 'new', on: s.first_charge, charges: Number(s.charges) });
    const r = returned(datesById?.[s.id], s.cycle);
    if (r && ago(today, r.on) <= WATCH.backDays) out.push({ id: s.id, type: 'back', on: r.on, gapDays: r.gapDays });
  }
  return out.sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0));
}

// worthIt: Set of ids whose latest rating is "Not worth it"; pass null/omit when flag worth_it is off (rule not applied).
// Most reasons first, then name. yearlyCost is in the subscription's own currency (never summed across currencies).
export function cancelCandidates(subs: WatchSub[], datesById: DatesById | undefined, today: string, worthIt?: Set<string> | null, nameOf: (id: string) => string = id => id): CancelCandidate[] {
  const out: CancelCandidate[] = [];
  for (const s of subs) {
    const reasons: CancelReason[] = [];
    const r = returned(datesById?.[s.id], s.cycle);
    if (rose(s, WATCH.ruleRiseDays, today)) reasons.push('price');
    if (worthIt?.has(s.id)) reasons.push('notWorth');
    if (r && ago(today, r.on) <= WATCH.ruleBackDays) reasons.push('back');
    if (reasons.length) out.push({ id: s.id, reasons, pct: reasons.includes('price') ? pct(s) : undefined, yearlyCost: Number(s.amount) * (s.cycle === 'Yearly' ? 1 : 12) });
  }
  return out.sort((a, b) => b.reasons.length - a.reasons.length || nameOf(a.id).localeCompare(nameOf(b.id)));
}

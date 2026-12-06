// Pure helpers for the weekly check-in: week window, card order, streak, summary. No DOM, no network.
// Week = Saturday..Friday, Cairo dates as 'YYYY-MM-DD'. Due from Friday; the target is the latest week whose Friday is today or earlier.
import type { Transaction } from '../types/domain';
import { SPEND_KINDS } from './kinds';

const addDays = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const cairoDay = (ts: string | number | Date): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(ts));

export interface WeekWindow { start: string; end: string; next: string }
// today 'YYYY-MM-DD' -> { start: Saturday, end: Friday, next: following Friday }
export function weekWindow(today: string): WeekWindow {
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 Sun .. 6 Sat
  const end = addDays(today, -((dow + 2) % 7)); // days since the last Friday (Fri = 5)
  return { start: addDays(end, -6), end, next: addDays(end, 7) };
}

type CardRow = Pick<Transaction, 'kind' | 'category_id' | 'amount_egp' | 'amount'>;
// Spending only; uncategorised first, then largest first.
export const cardOrder = <T extends CardRow>(rows: T[]): T[] =>
  rows.filter(r => r.kind != null && (SPEND_KINDS as readonly string[]).includes(r.kind))
    .map(r => ({ r, u: r.category_id === 'uncategorised' ? 0 : 1, a: Math.abs(Number(r.amount_egp ?? r.amount) || 0) }))
    .sort((x, y) => x.u - y.u || y.a - x.a).map(x => x.r);

// done: week_start dates of finished check-ins. Counts back from the target week; an unfinished target does not break a live streak.
export function streak(done: readonly string[], weekStart: string): number {
  const d = new Set(done);
  let s = 0;
  for (let w = d.has(weekStart) ? weekStart : addDays(weekStart, -7); d.has(w); w = addDays(w, -7)) s++;
  return s;
}

export type CardStatus = 'ok' | 'chg' | 'skp';
export interface CheckinSummary { reviewed: number; changed: number; skipped: number; notWorth: number; notWorthEgp: number; spend: number }
type SummaryRow = Pick<Transaction, 'id' | 'kind' | 'amount_egp' | 'worth_it'>;

// status: id -> 'ok' | 'chg' | 'skp'.
export function summary(rows: readonly SummaryRow[], status: Record<string, CardStatus | undefined>): CheckinSummary {
  const out: CheckinSummary = { reviewed: 0, changed: 0, skipped: 0, notWorth: 0, notWorthEgp: 0, spend: 0 };
  for (const r of rows) {
    const s = r.id == null ? undefined : status[r.id];
    const egp = Number(r.amount_egp) || 0;
    if (s === 'skp') out.skipped++;
    else if (s) { out.reviewed++; if (s === 'chg') out.changed++; }
    out.spend += r.kind === 'refund' ? -egp : egp;
    if (r.worth_it === false && r.kind !== 'refund') { // same rule as v_monthly_regret: charge and cash_expense only
      out.notWorth++; out.notWorthEgp += egp;
    }
  }
  return out;
}

// Pure helpers for the weekly check-in (task 126): week window, card order, streak, summary. No DOM, no network.
// Week = Saturday..Friday, Cairo dates as 'YYYY-MM-DD'. Due from Friday; the target is the latest week whose Friday is today or earlier.
import { SPEND_KINDS } from '../rating.js';

const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const cairoDay = ts => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(ts));

// today 'YYYY-MM-DD' -> { start: Saturday, end: Friday, next: following Friday }
export function weekWindow(today) {
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 Sun .. 6 Sat
  const end = addDays(today, -((dow + 2) % 7)); // days since the last Friday (Fri = 5)
  return { start: addDays(end, -6), end, next: addDays(end, 7) };
}

// rows: { kind, category_id, amount_egp, amount }. Spending only; uncategorised first, then largest first.
export const cardOrder = rows => rows.filter(r => SPEND_KINDS.includes(r.kind))
  .map(r => ({ r, u: r.category_id === 'uncategorised' ? 0 : 1, a: Math.abs(Number(r.amount_egp ?? r.amount) || 0) }))
  .sort((x, y) => x.u - y.u || y.a - x.a).map(x => x.r);

// done: week_start dates of finished check-ins. Counts back from the target week; an unfinished target does not break a live streak.
export function streak(done, weekStart) {
  const d = new Set(done);
  let s = 0;
  for (let w = d.has(weekStart) ? weekStart : addDays(weekStart, -7); d.has(w); w = addDays(w, -7)) s++;
  return s;
}

// status: id -> 'ok' | 'chg' | 'skp'. rows need amount_egp and worth_it.
export function summary(rows, status) {
  const out = { reviewed: 0, changed: 0, skipped: 0, notWorth: 0, notWorthEgp: 0, spend: 0 };
  for (const r of rows) {
    const s = status[r.id], egp = Number(r.amount_egp) || 0;
    if (s === 'skp') out.skipped++; else if (s) { out.reviewed++; if (s === 'chg') out.changed++; }
    out.spend += r.kind === 'refund' ? -egp : egp;
    if (r.worth_it === false && r.kind !== 'refund') { // same rule as v_monthly_regret: charge and cash_expense only
       out.notWorth++; out.notWorthEgp += egp; }
  }
  return out;
}

export function selfCheck() {
  const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); };
  // Made-up dates: 2026-11-27 is a Friday.
  eq(weekWindow('2026-11-27'), { start: '2026-11-21', end: '2026-11-27', next: '2026-12-04' }, 'friday');
  eq(weekWindow('2026-11-28').end, '2026-11-27', 'saturday');
  eq(weekWindow('2026-11-26').end, '2026-11-20', 'thursday is the old week');
  eq(weekWindow('2026-11-29').start, '2026-11-21', 'sunday');
  const rows = [{ id: 1, kind: 'charge', category_id: 'food', amount_egp: 50 }, { id: 2, kind: 'atm', category_id: 'cash', amount_egp: 900 },
    { id: 3, kind: 'cash_expense', category_id: 'uncategorised', amount_egp: 10 }, { id: 4, kind: 'charge', category_id: 'food', amount_egp: 80 }];
  eq(cardOrder(rows).map(r => r.id), [3, 4, 1], 'order');
  eq(streak(['2026-11-14', '2026-11-07', '2026-10-24'], '2026-11-21'), 2, 'live streak, target open');
  eq(streak(['2026-11-21', '2026-11-14'], '2026-11-21'), 2, 'target done');
  eq(streak(['2026-11-07'], '2026-11-21'), 0, 'missed week resets');
  const s = summary([{ id: 1, kind: 'charge', amount_egp: 50, worth_it: false }, { id: 2, kind: 'refund', amount_egp: 20 }, { id: 3, kind: 'charge', amount_egp: 5 }, { id: 4, kind: 'refund', amount_egp: 7, worth_it: false }],
    { 1: 'chg', 2: 'ok', 3: 'skp' });
  eq(s, { reviewed: 2, changed: 1, skipped: 1, notWorth: 1, notWorthEgp: 50, spend: 28 }, 'summary');
  return true;
}

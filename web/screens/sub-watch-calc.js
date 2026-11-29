// Pure rules for subscription watch (design: docs/design/subscription-watch/DESIGN.md). No DOM, no fetching.
// subs: rows of `subscriptions`; datesById: {subscription id: ['YYYY-MM-DD', ...]} charge dates; today: 'YYYY-MM-DD'.
export const WATCH = { priceDays: 60, newDays: 30, backDays: 30, ruleRiseDays: 365, ruleBackDays: 183, gapCycles: 1.5 };
const CYCLE_DAYS = { Monthly: 30.4, Yearly: 365 };
const day = s => Date.parse(`${s}T00:00:00Z`) / 864e5;
const ago = (today, d) => day(today) - day(d);
const pct = s => Math.round((Number(s.amount) - Number(s.previous_price)) / Number(s.previous_price) * 100);

// Last charge that came after a gap of more than 1.5 cycles -> { on, gapDays } or null.
export function returned(dates, cycle) {
  const d = [...(dates || [])].sort(), limit = (CYCLE_DAYS[cycle] || CYCLE_DAYS.Monthly) * WATCH.gapCycles;
  for (let i = d.length - 1; i > 0; i--) if (day(d[i]) - day(d[i - 1]) > limit) return { on: d[i], gapDays: Math.round(day(d[i]) - day(d[i - 1])) };
  return null;
}

// shortcut: no price-change date column, so the rise is dated by last_charge (the newest, higher price); add a column if exact dates matter.
const rose = (s, within, today) => s.previous_price != null && Number(s.amount) > Number(s.previous_price) && !!s.last_charge && ago(today, s.last_charge) <= within;

// Newest first, one alert per subscription per type: [{ id, type: 'price'|'new'|'back', on, pct?, gapDays?, charges? }]
export function alerts(subs, datesById, today) {
  const out = [];
  for (const s of subs) {
    if (rose(s, WATCH.priceDays, today)) out.push({ id: s.id, type: 'price', on: s.last_charge, pct: pct(s) });
    if (s.first_charge && Number(s.charges) >= 2 && ago(today, s.first_charge) <= WATCH.newDays) out.push({ id: s.id, type: 'new', on: s.first_charge, charges: Number(s.charges) });
    const r = returned(datesById?.[s.id], s.cycle);
    if (r && ago(today, r.on) <= WATCH.backDays) out.push({ id: s.id, type: 'back', on: r.on, gapDays: r.gapDays });
  }
  return out.sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0));
}

// worthIt: Set of ids whose latest rating is "Not worth it"; pass null/omit when flag worth_it is off (rule not applied).
// Returns [{ id, reasons: ['price'|'notWorth'|'back'], pct?, yearlyCost }], most reasons first, then name.
// nameOf: id -> shown name. yearlyCost is in the subscription's own currency (never summed across currencies).
export function cancelCandidates(subs, datesById, today, worthIt, nameOf = id => id) {
  const out = [];
  for (const s of subs) {
    const reasons = [], r = returned(datesById?.[s.id], s.cycle);
    if (rose(s, WATCH.ruleRiseDays, today)) reasons.push('price');
    if (worthIt?.has(s.id)) reasons.push('notWorth');
    if (r && ago(today, r.on) <= WATCH.ruleBackDays) reasons.push('back');
    if (reasons.length) out.push({ id: s.id, reasons, pct: reasons.includes('price') ? pct(s) : undefined, yearlyCost: Number(s.amount) * (s.cycle === 'Yearly' ? 1 : 12) });
  }
  return out.sort((a, b) => b.reasons.length - a.reasons.length || String(nameOf(a.id)).localeCompare(String(nameOf(b.id))));
}

// self-check: node -e "import('./web/screens/sub-watch-calc.js').then(m => m.selfCheck())"
export function selfCheck() {
  const ok = (c, m) => { if (!c) throw new Error(`sub-watch-calc: ${m}`); };
  const today = '2026-11-20';
  const m = { id: 'a', cycle: 'Monthly', amount: 120, previous_price: 100, first_charge: '2026-01-05', last_charge: '2026-11-05', charges: 11 };
  const y = { id: 'b', cycle: 'Yearly', amount: 600, previous_price: null, first_charge: '2024-03-01', last_charge: '2026-11-10', charges: 3 };
  const nw = { id: 'c', cycle: 'Monthly', amount: 50, previous_price: null, first_charge: '2026-11-01', last_charge: '2026-11-15', charges: 2 };
  const dates = {
    a: ['2026-08-05', '2026-09-05', '2026-10-05', '2026-11-05'],
    b: ['2024-03-01', '2025-03-01', '2026-11-10'], // 619 days > 1.5 years
    c: ['2026-11-01', '2026-11-15'],
  };
  ok(returned(dates.a, 'Monthly') === null, 'steady monthly has no return');
  ok(returned(['2026-01-01', '2026-02-01', '2026-03-17'], 'Monthly') === null, '45 days is not over 1.5 monthly cycles (45.6)');
  ok(returned(['2026-01-01', '2026-02-01', '2026-03-20'], 'Monthly')?.on === '2026-03-20', 'monthly gap > 1.5 cycles');
  ok(returned(['2024-03-01', '2025-03-01', '2026-03-01'], 'Yearly') === null, 'steady yearly has no return');
  ok(returned(dates.b, 'Yearly')?.gapDays === 619, 'yearly gap');
  const a = alerts([m, y, nw], dates, today);
  ok(a.map(x => x.type + x.id).join() === 'backb,pricea,newc' && a[1].pct === 20, 'newest first');
  ok(alerts([{ ...m, last_charge: '2026-08-01' }], dates, today).length === 0, 'old price rise is quiet');
  ok(alerts([{ ...m, previous_price: 150 }], dates, today).length === 0, 'price drop never alerts');
  ok(alerts([{ ...nw, charges: 1 }], {}, today).length === 0, 'one charge is not recurring');
  const cc = cancelCandidates([m, y, nw], dates, today, new Set(['a']));
  ok(cc.length === 2 && cc[0].id === 'a' && cc[0].reasons.join() === 'price,notWorth' && cc[0].yearlyCost === 1440, 'rise + not worth it ranks first, monthly x12');
  ok(cc[1].id === 'b' && cc[1].reasons.join() === 'back' && cc[1].yearlyCost === 600, 'yearly cost as is');
  ok(cancelCandidates([m], dates, today, null)[0].reasons.join() === 'price', 'worth_it off: rule not applied');
  ok(cancelCandidates([{ ...m, last_charge: '2025-10-01' }], dates, today).length === 0, 'rise over 12 months ago is dropped');
}

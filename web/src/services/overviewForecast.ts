// Pure: the one forecast the hero and the pace chart share (EGP). Closed months have none.
import { daysIn, renewalsToCome, steadyForecast, totals, type Forecast, type Renewals } from './overviewCalc';
import { monthRate } from './referenceHelpers';
import type { LinkedTx } from './subLinksCalc';
import type { MonthlyTotals, Rate, Subscription, SubscriptionLink } from '../types/domain';
import { prevMonth } from './format';

export interface ForecastInputs {
  row: Partial<MonthlyTotals> | null; prev: Partial<MonthlyTotals> | null; month: string; today: string; rates: readonly Rate[];
  subs: Subscription[]; links: SubscriptionLink[]; linked: LinkedTx[];
}

/** Spent + renewals still to come + day-to-day pace x days left. Null for a closed month or a month with no totals row. */
export function forecastFor({ row, prev, month, today, rates, subs, links, linked }: ForecastInputs): { fc: Forecast; ren: Renewals } | null {
  if (!row || month !== today.slice(0, 7)) return null;
  const x = totals(row), p = prev ? totals(prev) : null, dim = daysIn(month);
  const usdRate = Number(monthRate(rates, month)?.egp_per_usd) || null;
  const ren = renewalsToCome(subs, links, today, `${month}-${String(dim).padStart(2, '0')}`, usdRate, linked);
  const fc = steadyForecast({
    spent: x.spent, fixed: x.subs + x.inst, day: Number(today.slice(8)), daysInMonth: dim, toCome: ren.egp + Math.max(0, (p?.inst ?? 0) - x.inst),
    prev: p && { spent: p.spent, fixed: p.subs + p.inst, days: daysIn(prevMonth(month)) },
  });
  return fc && { fc, ren };
}

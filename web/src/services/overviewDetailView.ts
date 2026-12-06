// Pure: the "What counts as an expense" and "Money moving" figures, in the shown currency.
import { totals } from './overviewCalc';
import type { SpendRow } from './overviewChartsData';
import type { MonthlyTotals } from '../types/domain';

export interface DetailView {
  /** Foreign purchases are all in US dollars (so the row can say "Dollar purchases"). */
  allUsd: boolean; foreignCount: number;
  card: number; foreign: number; cash: number; refunds: number; spent: number;
  withdrawn: number; xIn: number; xOut: number; repaid: number;
}

export function detailView(row: Partial<MonthlyTotals>, rows: readonly SpendRow[], k: number): DetailView {
  const x = totals(row);
  const allUsd = rows.every((r) => !r.currency || r.currency === 'EGP' || r.currency === 'USD') && Object.keys(x.pending).every((c) => c === 'USD');
  return {
    allUsd, foreignCount: x.foreignCount,
    card: x.card * k, foreign: x.foreign * k, cash: x.cash * k, refunds: x.refunds * k, spent: x.spent * k,
    withdrawn: x.withdrawn * k, xIn: x.xIn * k, xOut: x.xOut * k, repaid: x.repaid * k,
  };
}

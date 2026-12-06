// Pure: the charges dialog total. Declined attempts are never counted.
import type { TxItem } from './transactionRow';
import { CHARGES_LIMIT } from './subChargesData';

/** Paid rows summed per currency, EGP first then A-Z. No conversion (a rate may be missing). */
export function totalsByCurrency(rows: readonly Pick<TxItem, 'kind' | 'currency' | 'amount'>[]): [string, number][] {
  const m = new Map<string, number>();
  for (const x of rows) if (x.kind !== 'declined') m.set(x.currency ?? 'EGP', (m.get(x.currency ?? 'EGP') ?? 0) + Number(x.amount));
  return [...m].sort(([a], [b]) => (a === 'EGP' ? -1 : b === 'EGP' ? 1 : a.localeCompare(b)));
}

/** When older charges are cut off, the sum covers only the listed ones, and the label says so. */
export const isCut = (count: number): boolean => count > CHARGES_LIMIT;

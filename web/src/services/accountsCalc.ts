// Accounts list: pure sort and mask, no DOM.
import type { Account } from '../types/domain';

export const MASKED = /^\w+:\d{4}$/;
// "•••• 4017" for BANK:4017; '' for cash and BANK:main (the SMS has no card number).
export const mask = (id: string): string => (MASKED.test(id) ? `•••• ${id.split(':')[1] ?? ''}` : '');

// Spend high first, ties by name; accounts with no transactions last, by name. Cash is not pinned.
export function sortAccounts<T extends Account>(rows: T[], nameOf: (a: T) => string): T[] {
  const byName = (a: T, b: T) => nameOf(a).localeCompare(nameOf(b));
  const hasTx = (a: T) => (a.tx_count ?? 0) > 0;
  const used = rows.filter(hasTx).sort((a, b) => Number(b.spent_egp) - Number(a.spent_egp) || byName(a, b));
  return [...used, ...rows.filter(a => !hasTx(a)).sort(byName)];
}

export type AccountKind = 'cash' | 'card' | 'account';
export const accountKind = (a: { id: string; type?: string | null }): AccountKind =>
  a.id === 'cash' ? 'cash' : /card/i.test(a.type ?? '') ? 'card' : 'account';

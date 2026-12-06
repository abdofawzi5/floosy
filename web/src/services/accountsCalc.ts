// Accounts list: pure sort and mask, no DOM.
import type { Account } from '../types/domain';

export const MASKED = /^\w+:\d{4}$/;
// "•••• 4017" for BANK:4017; '' for cash and BANK:main (the SMS has no card number).
export const mask = (id: string): string => (MASKED.test(id) ? `•••• ${id.split(':')[1] ?? ''}` : '');

// Spend high first, ties by name; accounts with no transactions last, by name. Cash is not pinned.
export function sortAccounts(rows: Account[], nameOf: (a: Account) => string): Account[] {
  const byName = (a: Account, b: Account) => nameOf(a).localeCompare(nameOf(b));
  const hasTx = (a: Account) => (a.tx_count ?? 0) > 0;
  const used = rows.filter(hasTx).sort((a, b) => Number(b.spent_egp) - Number(a.spent_egp) || byName(a, b));
  return [...used, ...rows.filter(a => !hasTx(a)).sort(byName)];
}

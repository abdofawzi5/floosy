// Accounts list: pure sort and mask, no DOM.
export const MASKED = /^\w+:\d{4}$/;
// "•••• 4017" for BANK:4017; '' for cash and BANK:main (the SMS has no card number).
export const mask = id => (MASKED.test(id) ? `•••• ${id.split(':')[1]}` : '');
// Spend high first, ties by name; accounts with no transactions last, by name. Cash is not pinned.
export function sortAccounts(rows, nameOf) {
  const byName = (a, b) => nameOf(a).localeCompare(nameOf(b));
  const used = rows.filter(a => a.tx_count > 0).sort((a, b) => Number(b.spent_egp) - Number(a.spent_egp) || byName(a, b));
  return [...used, ...rows.filter(a => !(a.tx_count > 0)).sort(byName)];
}

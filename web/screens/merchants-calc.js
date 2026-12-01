// Merchants list: pure search and sort, no DOM.
import { normalize } from '../combobox.js';

export const SORTS = ['spend', 'count', 'name', 'seen'];
export const DEFAULT_SORT = 'spend';
export const nameOf = m => m.display_name?.trim() || m.id;

const byName = (a, b) => nameOf(a).localeCompare(nameOf(b));
const KEY = {
  spend: (a, b) => Number(b.spent_egp) - Number(a.spent_egp),
  count: (a, b) => b.tx_count - a.tx_count,
  seen: (a, b) => String(b.last_seen).localeCompare(String(a.last_seen)),
  name: () => 0,
};

// Matches the name or the bank descriptor (Arabic-safe). Merchants with no transactions go last, by name, whatever the sort.
export function listMerchants(rows, { q = '', sort = DEFAULT_SORT } = {}) {
  const n = normalize(q.trim());
  const hit = n ? rows.filter(m => normalize(nameOf(m)).includes(n) || normalize(m.id).includes(n)) : rows;
  const cmp = KEY[sort] ?? KEY[DEFAULT_SORT];
  const used = hit.filter(m => m.tx_count > 0).sort((a, b) => cmp(a, b) || byName(a, b));
  return [...used, ...hit.filter(m => !(m.tx_count > 0)).sort(byName)];
}

// Links migration 024 will drop: same currency+amount among the merged merchants, plus all of them when the kept merchant already has one.
export function droppedLinks(links, keep, merge) {
  const key = l => `${l.currency}|${Number(l.amount)}`;
  const kept = new Set(links.filter(l => l.merchant_id === keep).map(key)), groups = new Map();
  for (const l of links) if (merge.includes(l.merchant_id)) groups.set(key(l), (groups.get(key(l)) || 0) + 1);
  let n = 0;
  for (const [k, c] of groups) n += kept.has(k) ? c : c - 1;
  return n;
}

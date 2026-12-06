// Review category suggestions (design: docs/design/smart-data). Pure: no DOM, no fetch.
import type { Category } from '../types/domain';

const PREFIX = /^(PAYPAL|SQ|SP|GOOGLE)\s*\*\s*/i;
const SKIP = new Set(['WWW', 'HTTP', 'HTTPS', 'COM', 'THE']); // taken out, next word is used
const BLOCK = new Set(['SHOP', 'STORE', 'MARKET', 'MALL', 'PAY', 'PAYMENT', 'ONLINE', 'BANK', 'ATM', 'POS', 'EGYPT', 'CAIRO', 'GIZA']); // generic: no key
export const AGREE = 0.8;

export interface KnownMerchant { id: string; category_id: string | null }
export interface Suggestion { category_id: string; likeId: string }

// Name key shared by branches of one merchant; '' = no key.
export function keyOf(id: string): string {
  const words = id.replace(PREFIX, '').toUpperCase().replace(/[\p{N}\p{P}\p{S}_]+/gu, ' ').split(/\s+/);
  const w = words.find(x => [...x].length >= 3 && !SKIP.has(x));
  return w && !BLOCK.has(w) ? w : '';
}

// Known = enabled category, not 'uncategorised'.
// Map(id -> suggestion) for inbox ids where >= 80% of known merchants with the same key share a category.
export function suggest(inboxIds: string[], knownMerchants: KnownMerchant[], categories: Pick<Category, 'id' | 'disabled'>[]): Map<string, Suggestion> {
  const ok = new Set(categories.filter(c => !c.disabled && c.id !== 'uncategorised').map(c => c.id));
  const byKey = new Map<string, KnownMerchant[]>();
  for (const m of [...knownMerchants].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    const k = m.category_id != null && ok.has(m.category_id) ? keyOf(m.id) : '';
    if (k) byKey.set(k, [...(byKey.get(k) ?? []), m]);
  }
  const out = new Map<string, Suggestion>();
  for (const id of inboxIds) {
    const group = byKey.get(keyOf(id));
    if (!group) continue;
    const counts = new Map<string | null, number>();
    for (const m of group) counts.set(m.category_id, (counts.get(m.category_id) ?? 0) + 1);
    const top = [...counts].sort((a, b) => b[1] - a[1])[0];
    if (!top) continue;
    const [cat, n] = top;
    const like = group.find(m => m.category_id === cat);
    if (cat != null && like && n >= AGREE * group.length) out.set(id, { category_id: cat, likeId: like.id });
  }
  return out;
}

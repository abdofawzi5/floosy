// Review category suggestions (design: docs/design/smart-data). Pure: no DOM, no fetch.
const PREFIX = /^(PAYPAL|SQ|SP|GOOGLE)\s*\*\s*/i;
const SKIP = new Set(['WWW', 'HTTP', 'HTTPS', 'COM', 'THE']); // taken out, next word is used
const BLOCK = new Set(['SHOP', 'STORE', 'MARKET', 'MALL', 'PAY', 'PAYMENT', 'ONLINE', 'BANK', 'ATM', 'POS', 'EGYPT', 'CAIRO', 'GIZA']); // generic: no key
export const AGREE = 0.8;

// Name key shared by branches of one merchant; '' = no key.
export function keyOf(id) {
  const words = id.replace(PREFIX, '').toUpperCase().replace(/[\p{N}\p{P}\p{S}_]+/gu, ' ').split(/\s+/);
  const w = words.find(x => [...x].length >= 3 && !SKIP.has(x));
  return w && !BLOCK.has(w) ? w : '';
}

// knownMerchants: [{id, category_id}]; categories: [{id, disabled}]. Known = enabled category, not 'uncategorised'.
// Returns Map(id -> {category_id, likeId}) for inbox ids where >= 80% of known merchants with the same key share a category.
export function suggest(inboxIds, knownMerchants, categories) {
  const ok = new Set(categories.filter(c => !c.disabled && c.id !== 'uncategorised').map(c => c.id));
  const byKey = new Map();
  for (const m of [...knownMerchants].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    const k = ok.has(m.category_id) ? keyOf(m.id) : '';
    if (k) (byKey.get(k) || byKey.set(k, []).get(k)).push(m);
  }
  const out = new Map();
  for (const id of inboxIds) {
    const group = byKey.get(keyOf(id));
    if (!group) continue;
    const counts = new Map();
    for (const m of group) counts.set(m.category_id, (counts.get(m.category_id) || 0) + 1);
    const [cat, n] = [...counts].sort((a, b) => b[1] - a[1])[0];
    if (n >= AGREE * group.length) out.set(id, { category_id: cat, likeId: group.find(m => m.category_id === cat).id });
  }
  return out;
}

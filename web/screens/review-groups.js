// Review rule helpers (design: docs/design/review-groups). Pure: no DOM, no fetch.

// Half-typed rule patterns per merchant key {pat, saved}; module scope so a re-render keeps them.
export const drafts = new Map();
export const draftFor = (key, merchantId) => drafts.get(key) || drafts.set(key, { pat: merchantId, saved: false }).get(key);


// Same test as rule_category: plain text = case-insensitive contains, "re:" = regex. Invalid regex -> null.
export function matches(pattern, merchantId) {
  if (!pattern.startsWith('re:')) return merchantId.toUpperCase().includes(pattern.toUpperCase());
  try { return new RegExp(pattern.slice(3), 'i').test(merchantId); } catch { return null; }
}

// Pattern for a group (default = its key) and which members it misses. valid=false on empty/bad regex.
export function rulePattern(group, pattern = group.key) {
  const p = pattern.trim(), ids = group.members.map(m => m.merchant_id);
  const res = p ? ids.map(id => matches(p, id)) : [null];
  const valid = res.every(r => r !== null);
  const unmatched = valid ? ids.filter((_, i) => !res[i]) : [];
  return { pattern: p, valid, matchesAll: valid && !unmatched.length, unmatched };
}

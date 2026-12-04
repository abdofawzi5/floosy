// Pure: what each Review item is missing (design: docs/design/subs-review-missing, section 3). No DOM, no fetch.
// Case C is cut in the design, so B (link website) is the only website case and a subscription is never listed twice for it.
import { cairoMonth } from '../format.js';
import { matchLinks } from './sub-links-calc.js';
import { needsLook, noCycle } from './sub-summary-calc.js';

// Owner rule (2026-12-04): Review never asks about data older than this. Old data stays in the database.
export const REVIEW_FROM = '2025-01-01';
const recent = r => !r.last_charge || r.last_charge >= REVIEW_FROM; // no date (orphan link) is not old data

// review: v_review rows. subs: subscriptions rows. links: subscription_links rows.
// ratePending: v_transactions rows with rate_pending (need occurred_at). linked: linkedCharges() rows.
// -> [{ case, items }] for non-empty groups, order A B D E F G. Items: A { review }, B { link }, D { row }, E { row, link },
// F { row, link }, G { month: 'YYYY-MM', count }. Skipped D items are not stored, so D comes back every visit.
export function missing({ review = [], subs = [], links = [], ratePending = [], linked = [] }) {
  const { rows, orphans } = matchLinks(subs, links, linked);
  const all = [...rows, ...orphans];
  const months = new Map();
  for (const t of ratePending) { const m = cairoMonth(t.occurred_at); months.set(m, (months.get(m) || 0) + 1); }
  const groups = [
    ['A', review.map(r => ({ review: r }))],
    ['B', links.filter(l => !l.app_domain).map(l => ({ link: l }))],
    ['D', rows.filter(r => recent(r) && needsLook(r) && !r.orphan && !r.link && !r.linkedTo).map(r => ({ row: r }))],
    ['E', rows.filter(r => recent(r) && r.differs).map(r => ({ row: r, link: r.link }))],
    ['F', noCycle(all).filter(recent).map(r => ({ row: r, link: r.link }))],
    ['G', [...months].filter(([m]) => m >= REVIEW_FROM.slice(0, 7)).sort().map(([month, count]) => ({ month, count }))],
  ];
  return groups.filter(([, items]) => items.length).map(([c, items]) => ({ case: c, items }));
}

// Nav badge: every group except D and H (suggestions, not gaps).
export const badgeCount = groups => groups.filter(g => g.case !== 'D' && g.case !== 'H').reduce((n, g) => n + g.items.length, 0);

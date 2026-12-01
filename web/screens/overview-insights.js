// Ordered insight cards, each behind a feature flag. A card module is only imported when its flag is on.
// A new card = one entry here: its flag (web/data.js FLAGS) and a loader whose module exports render(ctx) -> Node | null.
import { h } from '../dom.js';
import { isOn } from '../data.js';

const MAX_CARDS = 2;
export const INSIGHTS = [
  { flag: 'checkin', load: () => import('./checkin-prompt.js') },
  { flag: 'left_today', load: () => import('./left-today.js') },
  { flag: 'usd_view', load: () => import('./usd-view.js') },
  { flag: 'heatmap', load: () => import('./heatmap.js') },
  { flag: 'cash_check', load: () => import('./cash-check.js') },
  { flag: 'letter', load: () => import('./letter.js') },
  { flag: 'fees', load: () => import('./fees.js') },
  { flag: 'worth_it', load: () => import('./regret.js') },
];

// Returns the section, or null when no card is on (no heading, no spacing). A card that fails is skipped.
export async function mountInsights(ctx) {
  const cards = await Promise.all(INSIGHTS.filter(i => isOn(i.flag)).map(async i => {
    try { return await (await i.load()).render(ctx); } catch { return null; }
  }));
  const shown = cards.filter(Boolean).slice(0, MAX_CARDS); // calm: at most two ideas at a time
  return shown.length ? h('div', { class: 'insights' }, ...shown) : null;
}

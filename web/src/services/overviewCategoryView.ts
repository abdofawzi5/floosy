// Pure: what the category list, the share chart and the tag list show. Amounts leave here in the shown currency.
import { breakdown, isSpending } from './breakdownCalc';
import { budgetState, donutSlices, ranked, type BudgetState } from './chartCategoryCalc';
import { name, palVar, type Lang } from './referenceHelpers';
import type { TagRow } from './overviewChartsData';
import type { Category, MonthlySummary, Tag } from '../types/domain';

export interface CategoryItem {
  id: string; /** null: the Uncategorised row, named by the screen. */ label: string | null; spent: number; budget: number | null;
  state: BudgetState['kind']; /** Over budget by (shown currency). */ diff: number;
  icon: string | null; color: string | undefined; disabled: boolean;
}

export function categoryItems(summary: readonly MonthlySummary[], categories: readonly Category[], lang: Lang, k: number): CategoryItem[] {
  return ranked([...summary], [...categories]).map((r) => {
    const b = budgetState(r.spent, r.budget);
    return {
      id: r.id, label: r.cat ? name(r.cat, lang) : null, spent: r.spent * k, budget: r.budget === null ? null : r.budget * k,
      state: b.kind, diff: b.diff * k, icon: r.cat?.icon ?? null, color: r.cat ? palVar(r.cat.color, r.cat.color_hex) : undefined, disabled: !!r.cat?.disabled,
    };
  });
}

export interface ShareSlice { id: string; label: string | null; p: number; v: number; /** Names folded into "Other". */ includes: string }
export interface ShareView { slices: ShareSlice[]; total: number; chart: boolean }

/** Share of spending: slices under 3% (or past 7) fold into one "Other". */
export function shareView(items: readonly CategoryItem[], lang: Lang): ShareView {
  const d = donutSlices(items.map((r) => ({ id: r.id, v: r.spent })));
  const byId = new Map(items.map((r) => [r.id, r]));
  const sep = lang === 'ar' ? '، ' : ', ';
  return {
    total: d.total, chart: d.chart,
    slices: d.slices.map((s) => ({ id: s.id, label: byId.get(s.id)?.label ?? null, p: s.p, v: s.v,
      includes: (s.other ?? []).map((id) => byId.get(id)?.label ?? id).join(sep) })),
  };
}

export interface TagItem { id: string; label: string; spent: number; count: number; color: string | undefined; disabled: boolean }

/** Spending per tag, largest first. A purchase with two tags counts under both. */
export function tagItems(rows: readonly TagRow[], categories: readonly Category[], tags: readonly Tag[], lang: Lang, k: number): TagItem[] {
  const catById = new Map(categories.map((c) => [c.id, c]));
  const tagById = new Map(tags.map((t) => [t.id, t]));
  return breakdown([...rows].filter((r) => isSpending(r, catById)), (r) => r.tag_ids ?? []).map((r) => {
    const tg = tagById.get(r.id);
    return { id: r.id, label: tg ? name(tg, lang) : r.id, spent: r.spent * k, count: r.count, color: tg ? palVar(tg.color, tg.color_hex) : undefined, disabled: !!tg?.disabled };
  });
}

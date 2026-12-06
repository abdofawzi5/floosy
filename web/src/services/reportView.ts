// Turns the loaded rows and the picked filters into everything the Report cards show. Pure: no React, no fetching.
import type { Category, MerchantRef, Rate, Tag } from '../types/domain';
import type { BarPoint } from '../components/BarChart';
import type { ComboOption } from '../components/Combobox';
import { biggest, byCategory, byMerchant, byTag, select, summary, toUsd, trend, type RankedRow, type ReportSummary } from './reportCalc';
import { date, monthLabel } from './format';
import { SPEND_KINDS } from './kinds';
import { accountName, merchantName, monthRate, name, palVar, pickable, rowLabel, userCategories, type Lang } from './referenceHelpers';
import { days } from './tagRangeCalc';
import type { AccountLabel, ReportRow } from './reportData';
import type { KnownIds, ReportState } from './reportParams';

export interface ReportRefs { categories: Category[]; tags: Tag[]; merchants: MerchantRef[]; rates: Rate[]; accounts: AccountLabel[] }
export interface ReportCtx { today: string; usd: boolean; lang: Lang }

export interface RankItem {
  id: string; label: string; spent: number; count: number; isOther: boolean;
  /** Stored icon name; null draws the first letter of the label. */
  icon: string | null; color: string | undefined; disabled: boolean;
  /** Other only: the names it folds in, joined. */
  includes: string;
}
type Look = Pick<RankItem, 'icon' | 'color' | 'disabled'>;
export const KIND_KEYS = ['charge', 'refund', 'declined', 'atm', 'xfer_out', 'xfer_in', 'salary', 'card_payment', 'cash_expense'] as const;
export type KindKey = (typeof KIND_KEYS)[number] | 'other';
export type TxChip = 'declined' | 'ratePending' | 'notExpense' | 'manual';
export interface BiggestItem {
  id: string; title: string; kind: KindKey; date: string; categoryName: string | null; accountName: string;
  spend: boolean; icon: string; color: string | undefined; amount: number; chips: TxChip[];
}
export interface ReportModel {
  /** USD mode: months with no rate and how many rows they hold; their rows are left out. */
  missingRates: { months: string[]; count: number } | null;
  empty: boolean;
  kpi: ReportSummary;
  span: number;
  trend: { unit: 'day' | 'month'; points: BarPoint[]; /** Purchases per point, same order. */ counts: number[]; top: BarPoint | undefined };
  cats: RankItem[]; tags: RankItem[]; merchants: RankItem[];
  biggest: BiggestItem[];
}

const TOP = 5;
const KIND_ICON: Record<string, string> = { charge: 'credit-card', refund: 'arrow-down-left', declined: 'x', atm: 'banknote', xfer_out: 'arrow-up-right', xfer_in: 'arrow-down-left', salary: 'arrow-down-left', card_payment: 'credit-card', cash_expense: 'banknote' };

const kindKey = (k: string | null): KindKey => KIND_KEYS.find((x) => x === k) ?? 'other';

export function trendPoints(t: ReturnType<typeof trend>, lang: Lang): BarPoint[] {
  return t.buckets.map((b, i) => t.unit === 'day'
    ? { key: b.key, value: b.value, label: date(b.key, lang, { weekday: 'short', day: 'numeric', month: 'short' }), tick: String(Number(b.key.slice(8))), tickSub: i === 0 || b.key.endsWith('-01') ? date(b.key, lang, { month: 'short' }) : undefined }
    : { key: b.key, value: b.value, label: monthLabel(b.key, lang), tick: date(`${b.key}-01`, lang, { month: 'short' }), tickSub: i === 0 || b.key.endsWith('-01') ? b.key.slice(0, 4) : undefined });
}

function chipsOf(r: ReportRow, spend: boolean): TxChip[] {
  if (r.kind === 'declined') return ['declined'];
  if (r.rate_pending) return ['ratePending'];
  if (!spend) return ['notExpense'];
  return r.source === 'manual' ? ['manual'] : [];
}

export function buildReport(raw: ReportRow[], st: ReportState, refs: ReportRefs, { today, usd, lang }: ReportCtx): ReportModel {
  const catById = new Map(refs.categories.map((c) => [c.id, c]));
  const tagById = new Map(refs.tags.map((t) => [t.id, t]));
  let sel = select(raw, { from: st.from, to: st.to, cats: st.cat, tags: st.tag, merchants: st.merchant }, catById);
  let missingRates: ReportModel['missingRates'] = null;
  if (usd) {
    const u = toUsd(sel, (m) => monthRate(refs.rates, m)?.egp_per_usd);
    sel = u.rows;
    if (u.missing.length) missingRates = { months: u.missing.map((x) => x.month), count: u.missing.reduce((a, x) => a + x.count, 0) };
  }
  const tre = trend(sel, st.from, st.to);
  const points = trendPoints(tre, lang);
  const sep = lang === 'ar' ? '، ' : ', ';

  // Other folds the tail of the same breakdown asked again with no cut, and lists the names it folds in.
  const rank = (top: RankedRow[], all: RankedRow[], nameOf: (id: string) => string, look: (id: string) => Look): RankItem[] =>
    top.map((r) => r.isOther
      ? { id: r.id, label: '', spent: r.spent, count: r.count, isOther: true, icon: 'tag', color: 'var(--color-text-muted)', disabled: false, includes: all.slice(TOP).map((x) => nameOf(x.id)).join(sep) }
      : { id: r.id, label: nameOf(r.id), spent: r.spent, count: r.count, isOther: false, includes: '', ...look(r.id) });
  const catName = (id: string) => { const c = catById.get(id); return c ? name(c, lang) : id; };
  const tagName = (id: string) => { const t = tagById.get(id); return t ? name(t, lang) : id; };
  const catLook = (id: string): Look => { const c = catById.get(id); return { icon: c?.icon ?? null, color: palVar(c?.color, c?.color_hex), disabled: Boolean(c?.disabled) }; };
  const tagLook = (id: string): Look => { const t = tagById.get(id); return { icon: 'tag', color: palVar(t?.color, t?.color_hex), disabled: Boolean(t?.disabled) }; };
  const merchants: RankItem[] = byMerchant(sel).map((r) => ({ id: r.id, label: merchantName(refs.merchants, r.id), spent: r.spent, count: r.count, isOther: false, includes: '', icon: null, color: undefined, disabled: false }));

  const big: BiggestItem[] = biggest(sel).map((r, i) => {
    // v_transactions decides (migration 032); the kind list only covers a row that has no is_spend yet.
    const spend = r.is_spend ?? SPEND_KINDS.some((k) => k === r.kind);
    const cat = spend && r.category_id ? catById.get(r.category_id) : undefined;
    return {
      id: r.id ?? String(i), title: rowLabel(r, refs.merchants), kind: kindKey(r.kind), date: date(r.occurred_at ?? '', lang, { day: 'numeric', month: 'short', year: 'numeric' }),
      categoryName: cat ? name(cat, lang) : null, accountName: accountName(r.account_id, refs.accounts, lang), spend,
      icon: spend ? cat?.icon ?? 'tag' : KIND_ICON[r.kind ?? ''] ?? 'list', color: spend ? palVar(cat?.color, cat?.color_hex) : undefined,
      amount: -Number(r.spend_amount), chips: chipsOf(r, spend),
    };
  });
  return {
    missingRates, empty: sel.length === 0, kpi: summary(sel, { from: st.from, to: st.to, today }), span: days(st.from, st.to),
    trend: { unit: tre.unit, points, counts: tre.buckets.map((b) => b.count), top: points.reduce<BarPoint | undefined>((a, p) => (a && a.value >= p.value ? a : p), undefined) },
    cats: rank(byCategory(sel), byCategory(sel, Infinity), catName, catLook), tags: rank(byTag(sel), byTag(sel, Infinity), tagName, tagLook),
    merchants, biggest: big,
  };
}

export interface FilterOptions { cat: ComboOption[]; tag: ComboOption[]; merchant: ComboOption[] }

/** The three filter lists. Disabled categories are not offered, as before. */
export function filterOptions(refs: ReportRefs, lang: Lang): FilterOptions {
  return {
    cat: pickable(userCategories(refs.categories)).map((c) => ({ value: c.id, label: name(c, lang), icon: c.icon, color: palVar(c.color, c.color_hex) })),
    tag: refs.tags.map((t) => ({ value: t.id, label: name(t, lang), icon: 'tag', color: palVar(t.color, t.color_hex) })),
    merchant: refs.merchants.map((m) => ({ value: m.id, label: merchantName(refs.merchants, m.id) })).sort((a, b) => a.label.localeCompare(b.label, lang)),
  };
}

export const knownIds = (o: FilterOptions): KnownIds => ({ cat: new Set(o.cat.map((x) => x.value)), tag: new Set(o.tag.map((x) => x.value)), merchant: new Set(o.merchant.map((x) => x.value)) });

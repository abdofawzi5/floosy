// Pure: the rows and the one-question dialog of each "what's missing" card. Texts come from `t`; no DOM, no fetch.
import type { ReviewKey } from '../i18n/review';
import type { MerchantRef } from '../types/domain';
import { DOMAIN } from './brandSearch';
import { money, monthLabel, type Lang } from './format';
import { pluralForm } from './merchantsCalc';
import type { ReviewGroup } from './reviewMissingData';
import { rowName } from './subRowCalc';
import { CYCLES } from './subLinkForm';
import type { SubRow } from './subLinksCalc';

export type Tr = (key: ReviewKey, vars?: Record<string, string | number>) => string;
export type Ctx = { t: Tr; lang: Lang; merchants: readonly MerchantRef[] };
type Plural = 'd' | 't_confirm' | 't_new' | 't_norm' | 'pk_p' | 'pk_d' | 'pk_h';

/** A counted text: one key per plural form (`d_one`, `d_two`, ...). */
export const counted = (c: Ctx, prefix: Plural, n: number, vars: Record<string, string | number> = {}): string => c.t(`${prefix}_${pluralForm(c.lang, n)}`, { n, ...vars });

const cash = (c: Ctx, n: number | null, cur: string | null): string => money(Number(n), cur && /^[A-Z]{3}$/.test(cur) ? cur : 'EGP', c.lang);

/** Heading and one-line reason of each card. */
export const CARD_TEXT = {
  B: { title: 't_B', why: 'w_B' }, D: { title: 't_D', why: 'w_D' }, E: { title: 't_E', why: 'w_E' }, F: { title: 't_F', why: 'w_F' }, G: { title: 't_G', why: 'w_G' },
} as const satisfies Record<ReviewGroup['case'], { title: ReviewKey; why: ReviewKey }>;

export type ItemRow = { key: string; title: string; meta: string; linkLogo: string | null; rowId: string | null; hasCharges: boolean };

/** The rows of one card. `rowId` is the SubRow behind it (for the dialogs), null for B and G; `hasCharges` is false for a link with no bank merchant. */
export function itemRows(g: ReviewGroup, c: Ctx): ItemRow[] {
  const sub = (r: SubRow, meta: string): ItemRow => ({ key: r.id, title: rowName(r, c.merchants), meta, linkLogo: r.link?.logo_data ?? null, rowId: r.id, hasCharges: !!r.merchant_id });
  switch (g.case) {
    case 'B': return g.items.map(({ link }) => ({ key: String(link.id), title: link.name, meta: link.plan ?? '', linkLogo: link.logo_data, rowId: null, hasCharges: false }));
    case 'D': return g.items.map(({ row }) => sub(row, cash(c, row.amount, row.currency)));
    case 'E': return g.items.map(({ row, link }) => sub(row, link ? c.t('now_plan', { a: cash(c, row.amount, row.currency), p: cash(c, link.amount, link.currency) }) : ''));
    case 'F': return g.items.map(({ row, link }) => sub(row, cash(c, link?.amount ?? row.amount, link?.currency ?? row.currency)));
    case 'G': return g.items.map(({ month, count }) => ({ key: month, title: monthLabel(month, c.lang), meta: c.t('charges', { n: count }), linkLogo: null, rowId: null, hasCharges: false }));
  }
}

export type AskView = {
  question: string; hint: string; progress: string;
  control: 'domain' | 'rate' | 'choice' | 'yesno';
  label?: string; options?: { value: string; label: string }[]; saveLabel: string;
};

/** The dialog for item `k` of a group. */
export function askView(g: ReviewGroup, k: number, c: Ctx): AskView {
  const { t } = c;
  const progress = g.items.length > 1 ? t('of', { i: k + 1, n: g.items.length }) : '';
  const rowOf = (r: SubRow) => rowName(r, c.merchants);
  switch (g.case) {
    case 'B': { const n = g.items[k]?.link.name ?? ''; return { question: t('q_B', { n }), hint: t('h_B'), progress, control: 'domain', label: t('l_dom'), saveLabel: t('save_dom') }; }
    case 'D': { const r = g.items[k]?.row; return { question: t('q_D', { n: r ? rowOf(r) : '' }), hint: t('h_D'), progress, control: 'yesno', saveLabel: t('yes') }; }
    case 'E': {
      const i = g.items[k];
      const a = i ? cash(c, i.row.amount, i.row.currency) : '';
      return { question: t('q_E', { n: i ? rowOf(i.row) : '', a }), hint: t('h_E', { p: i?.link ? cash(c, i.link.amount, i.link.currency) : '' }), progress, control: 'yesno', saveLabel: t('upd', { a }) };
    }
    case 'F': {
      const r = g.items[k]?.row;
      return { question: t('q_F', { n: r ? rowOf(r) : '' }), hint: t('h_F'), progress, control: 'choice', label: t('l_cyc'), saveLabel: t('save_cyc'), options: CYCLES.map((v) => ({ value: v, label: t(`c_${v}`) })) };
    }
    case 'G': { const m = monthLabel(g.items[k]?.month ?? '', c.lang); return { question: t('q_G', { m }), hint: t('h_G', { n: g.items[k]?.count ?? 0 }), progress, control: 'rate', label: t('l_rate'), saveLabel: t('save_rate') }; }
  }
}

/** The domain as saved (trimmed, lowercase), or the error text. Same rule as migration 010. */
export function checkDomain(raw: string, t: Tr): { value: string } | { error: string } {
  const value = raw.trim().toLowerCase();
  if (!value) return { error: t('empty_dom') };
  if (value.length > 253) return { error: t('e_dom_len') };
  return DOMAIN.test(value) ? { value } : { error: t('e_dom') };
}

/** The rate as a number, or the error text. */
export function checkRate(raw: string, t: Tr): { value: number } | { error: string } {
  const value = Number(raw.trim().replace(',', '.'));
  return value > 0 && value < 1e6 ? { value } : { error: t('bad_rate') };
}

// Pure: the text lines of a Subscriptions row. `tr` is the screen's translate function.
import { date, money, type Lang } from './format';
import type { Detail, Renew, RowChip, RowModel } from './subRowCalc';

export type Tr = (key: SubTextKey, vars?: Record<string, string | number>) => string;
export type SubTextKey = 'today' | 'tomorrow' | 'in_days' | 'renews' | 'lastp' | 'about' | 'wait' | 'lastd' | 'lastc' | 'Weekly' | 'Monthly' | 'Quarterly' | 'Half-yearly' | 'Yearly';

const CYCLES = ['Weekly', 'Monthly', 'Quarterly', 'Half-yearly', 'Yearly'] as const;
const isCycle = (c: string | null): c is (typeof CYCLES)[number] => CYCLES.some((k) => k === c);
const cycleText = (c: string | null, tr: Tr) => (isCycle(c) ? tr(c) : c ?? '');
const when = (days: number, tr: Tr) => (days <= 0 ? tr('today') : days === 1 ? tr('tomorrow') : tr('in_days', { n: days }));

export function renewText(r: Renew, lang: Lang, tr: Tr): string {
  if (!r) return '';
  if (r.kind === 'paid') return tr('lastp', { d: date(r.date, lang, { day: 'numeric', month: 'short', year: 'numeric' }) });
  return r.days < 0 ? date(r.next, lang) : `${when(r.days, tr)} · ${date(r.next, lang)}`;
}

function detailText(d: Detail, lang: Lang, tr: Tr): string {
  if (!d) return '';
  if (d.kind === 'wait') return tr('wait');
  if (d.kind === 'lastc') return tr('lastc', { a: money(d.amount, d.currency, lang) });
  return tr('lastd', { a: money(d.amount, d.currency, lang), d: date(d.date, lang, { day: 'numeric', month: 'short' }) });
}

/** Line 1: plan, cycle and the EGP equivalent. Line 2: detail and renewal. */
export function rowLines(m: RowModel, lang: Lang, tr: Tr): { plan: string; when: string } {
  const renews = m.renew?.kind === 'next' ? tr('renews', { d: renewText(m.renew, lang, tr) }) : renewText(m.renew, lang, tr);
  return {
    plan: [m.planName, cycleText(m.cycle, tr), m.aboutEgp != null && tr('about', { a: money(m.aboutEgp, 'EGP', lang) })].filter(Boolean).join(' · '),
    when: [detailText(m.detail, lang, tr), renews].filter(Boolean).join(' · '),
  };
}

export const priceUpText = (c: Extract<RowChip, { kind: 'priceUp' }>, lang: Lang) =>
  `${money(c.from, c.currency, lang)} → ${money(c.to, c.currency, lang)}${c.pct != null ? ` · ${c.pct}%` : ''}`;

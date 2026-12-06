// Pure: the sentence of one watch alert, and the watch inputs taken from Subscriptions rows.
import { date, money, type Lang } from './format';
import type { SubRow } from './subLinksCalc';
import type { WatchAlert } from './subWatchCalc';

type MsgKey = 'm_price' | 'm_new' | 'm_back';
export type MsgTr = (key: MsgKey, vars: Record<string, string | number>) => string;

export const isolate = (s: string) => `⁦${s}⁩`; // keeps an amount left-to-right inside Arabic text

/** Watch input: detected rows only (orphans are links with no charge), with the fields the watch rules read. */
export const watchSubs = (rows: readonly SubRow[]) => rows.map((r) => ({
  id: r.id, cycle: r.cycle, amount: r.amount, previous_price: r.previous_price ?? null,
  first_charge: r.first_charge ?? null, last_charge: r.last_charge ?? null, charges: r.charges ?? null,
}));

export function alertMessage(a: WatchAlert, s: SubRow, per: string, lang: Lang, tr: MsgTr): string {
  const cur = s.currency ?? 'EGP', d = date(a.on, lang), amount = isolate(money(Number(s.amount), cur, lang));
  if (a.type === 'price') return tr('m_price', { a: amount, per, b: isolate(money(Number(s.previous_price), cur, lang)), p: a.pct ?? 0, d });
  if (a.type === 'new') return tr('m_new', { a: amount, per, d, n: a.charges ?? 0 });
  return tr('m_back', { d, m: Math.max(1, Math.round((a.gapDays ?? 0) / 30.4)) });
}

import { money, type Lang } from './format';

/** Formatted money split so the number can be set in mono: sign + currency text before and after it. */
export function moneyParts(amount: number, currency: string, lang: Lang, sign: boolean): { before: string; amt: string; after: string } {
  const txt = money(amount, currency, lang, { sign });
  const m = /([−+]?)([\d,]+\.\d{2})/.exec(txt);
  if (!m) return { before: '', amt: txt, after: '' };
  return { before: m[1] + txt.slice(0, m.index), amt: m[2] ?? '', after: txt.slice(m.index + m[0].length) };
}

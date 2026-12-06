// Pure: check the subscription-link form like migrations 010 and 021 do, and the soft "same price" warning.
import type { SubscriptionLink } from '../types/domain';
import { DOMAIN } from './brandSearch';

export const CYCLES = ['Weekly', 'Monthly', 'Quarterly', 'Half-yearly', 'Yearly'] as const;
export const CURRENCIES = ['EGP', 'USD', 'EUR'] as const;
export type Cycle = (typeof CYCLES)[number];
export const isCycle = (c: string | null | undefined): c is Cycle => CYCLES.some((k) => k === c);

// eslint-disable-next-line no-control-regex -- control characters are exactly what is rejected
const CONTROL = /[\u0000-\u001F\u007F-\u009F]/;
const len = (s: string) => [...s].length;

export type LinkInput = { name: string; plan: string; price: string; domain: string; note: string; cycle: string; renewal: string; categoryId: string };
/** What the form writes. Currency and merchant are fixed when the link is created. */
export type LinkRecord = {
  name: string; plan: string | null; amount: number; cycle: string | null; category_id: string | null;
  next_renewal: string | null; app_domain: string | null; note: string | null;
};
export type LinkField = 'name' | 'plan' | 'price' | 'domain' | 'note' | 'cycle';
export type LinkErrorKey = 'e_name' | 'e_plan' | 'e_price' | 'e_dom_len' | 'e_dom' | 'e_note' | 'e_cycle';
export type LinkCheck = { rec: LinkRecord } | { field: LinkField; error: LinkErrorKey };

export const parsePrice = (s: string): number => Number(s.trim().replace(',', '.'));

/** The first problem wins, in form order. A cycle is required only when no charge was detected (nothing to detect it from). */
export function validateLink(i: LinkInput, detected: boolean): LinkCheck {
  const name = i.name.trim(), plan = i.plan.trim(), note = i.note.trim(), domain = i.domain.trim().toLowerCase(), price = parsePrice(i.price);
  if (!name || len(name) > 80 || CONTROL.test(name)) return { field: 'name', error: 'e_name' };
  if (len(plan) > 80 || CONTROL.test(plan)) return { field: 'plan', error: 'e_plan' };
  if (!(price > 0) || price >= 1e12) return { field: 'price', error: 'e_price' };
  if (domain.length > 253) return { field: 'domain', error: 'e_dom_len' };
  if (domain && !DOMAIN.test(domain)) return { field: 'domain', error: 'e_dom' };
  if (len(note) > 500) return { field: 'note', error: 'e_note' };
  if (!detected && !i.cycle) return { field: 'cycle', error: 'e_cycle' };
  return { rec: {
    name, plan: plan || null, amount: Math.round(price * 100) / 100, cycle: i.cycle || null, category_id: i.categoryId || null,
    next_renewal: i.renewal || null, app_domain: domain || null, note: note || null,
  } };
}

/** Create mode only: another link of this merchant with the same currency and price. A warning, never a block. */
export function samePricePeer(peers: readonly Pick<SubscriptionLink, 'name' | 'currency' | 'amount'>[], currency: string, priceText: string) {
  const p = parsePrice(priceText);
  return p > 0 ? peers.find((l) => l.currency === currency && Number(l.amount) === p) : undefined;
}

export type LogoLevel = 'link' | 'merchant' | 'letter';
/** Which logo shows: the link's, else the merchant's (not when several apps share the merchant), else a letter. */
export const logoLevel = (linkLogo: string | null | undefined, merchantLogo: string | null | undefined, shared: boolean): LogoLevel =>
  linkLogo ? 'link' : merchantLogo && !shared ? 'merchant' : 'letter';

export type LinkNote = 'diff' | 'wait' | 'two' | 'unlinked' | null;
/** The one banner at the top of the dialog. Adding with no charge at all has none. */
export function linkNote(row: { differs: boolean; orphan?: boolean } | null, hasLink: boolean, linkCount: number): LinkNote {
  if (!row) return null;
  if (row.differs) return 'diff';
  if (row.orphan) return 'wait';
  if (!hasLink) return linkCount >= 1 ? 'two' : 'unlinked';
  return null;
}

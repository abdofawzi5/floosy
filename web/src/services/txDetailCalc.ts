// Pure logic of the transaction detail dialog: the save record, the rate input, tag splits. No DOM, no fetching.
import type { Database } from '../types/database';
import type { Transaction } from '../types/domain';
import { cairoDay } from './format';
import { RATE } from './txFormCalc';

export type TxUpdate = Database['public']['Tables']['transactions']['Update'];

/** A rate above zero, in the same shape the form accepts, or null. */
export const parseRate = (text: string): number | null => {
  const v = text.trim();
  return RATE.test(v) && Number(v) > 0 ? Number(v) : null;
};

/** The EGP amount a typed rate would give, rounded to 2 decimals; null for an invalid rate. */
export const ratePreview = (usd: number, text: string): number | null => {
  const r = parseRate(text);
  return r === null ? null : Math.round(usd * r * 100) / 100;
};

/** Subscription picker value: '' = Automatic, '-' = not a subscription, else the link id. */
export const subStart = (row: Pick<Transaction, 'subscription_link_source' | 'subscription_link_id'>): string =>
  row.subscription_link_source === 'auto' ? '' : String(row.subscription_link_id ?? '-');

export type SaveInput = {
  /** SMS rows only: manual rows are changed in the form (task 387). */
  cat: string; note: string;
  /** null when the row has no subscription picker. */
  sub: string | null; subStart: string;
  /** Typed rate text; null when the row is not waiting for a rate. */
  rate: string | null;
};

/** What to write, only what changed or was entered. 'bad-rate' when a typed rate is not valid. A hand pick always sends 'manual' (the DB refuses 'claude' over 'manual'). */
export function saveRecord(i: SaveInput): TxUpdate | 'bad-rate' {
  const rec: TxUpdate = { category_override: i.cat || null, note: i.note.trim() || null };
  if (i.sub !== null && i.sub !== i.subStart) {
    rec.subscription_link_source = i.sub === '' ? 'auto' : 'manual';
    if (i.sub !== '') rec.subscription_link_id = i.sub === '-' ? null : Number(i.sub);
  }
  if (i.rate?.trim()) {
    const r = parseRate(i.rate);
    if (r === null) return 'bad-rate';
    rec.fx_rate = r;
    rec.fx_source = 'manual';
  }
  return rec;
}

/** The one tag whose selection differs between two sets (null when none). */
export const changedTag = (prev: ReadonlySet<string>, next: ReadonlySet<string>): string | null =>
  [...next].find((x) => !prev.has(x)) ?? [...prev].find((x) => !next.has(x)) ?? null;

export type DayRange = { since: string; until: string };
export const inRange = (r: DayRange, day: string): boolean => r.since <= day && day <= r.until;

/** Hand-added tags are the row's tags minus the inherited ones. */
export const handTags = (row: Pick<Transaction, 'tag_ids' | 'inherited_tag_ids'>): Set<string> => {
  const inh = new Set(row.inherited_tag_ids ?? []);
  return new Set((row.tag_ids ?? []).filter((x) => !inh.has(x)));
};

/** Category tags that apply on the row's day (a category tag can have since/until). */
export const activeCategoryTags = (links: readonly { tag_id: string; since: string | null; until: string | null }[], at: string): Set<string> => {
  const day = cairoDay(new Date(at));
  return new Set(links.filter((x) => (!x.since || x.since <= day) && (!x.until || day <= x.until)).map((x) => x.tag_id));
};

/** First enabled tag (not on the row yet) whose date range holds the row's day. */
/** Every tag id the row already has or the owner removed from it: none of these is suggested again. */
export const rowTagIds = (row: Pick<Transaction, 'tag_ids' | 'excluded_tag_ids'>): string[] => [...(row.tag_ids ?? []), ...(row.excluded_tag_ids ?? [])];

export function suggestedTag<T extends { id: string; disabled: boolean | null }>(
  tags: readonly T[], ranges: ReadonlyMap<string, readonly DayRange[]>, day: string, onRow: readonly string[],
): { tag: T; range: DayRange } | null {
  for (const tag of tags) {
    const range = (ranges.get(tag.id) ?? []).find((x) => inRange(x, day));
    if (range && !tag.disabled && !onRow.includes(tag.id)) return { tag, range };
  }
  return null;
}

/** Where an inherited tag comes from: the account, the category, both, or (neither) a date range. */
export const tagSource = (inAccount: boolean, inCategory: boolean): 'both' | 'acc' | 'cat' | 'range' => (inAccount ? (inCategory ? 'both' : 'acc') : inCategory ? 'cat' : 'range');

/** A tag can have several date ranges; group them by tag. */
export function groupRanges(rows: readonly (DayRange & { tag_id: string })[]): Map<string, DayRange[]> {
  const out = new Map<string, DayRange[]>();
  for (const r of rows) out.set(r.tag_id, [...(out.get(r.tag_id) ?? []), r]);
  return out;
}

/** The part of a `transaction-detail:` dialog id after the prefix: `<id>` or `<id>:<link id to pick>` (set when it returns from the subscription dialog). */
export function parseDetailId(rest: string): { id: string; pickSub?: string } {
  // Manual ids hold a colon (`manual:<uuid>`); link ids are numeric, so only a trailing `:<digits>` is a pick.
  const m = /^(.+):(\d+)$/.exec(rest);
  return m?.[1] && m[2] ? { id: m[1], pickSub: m[2] } : { id: rest };
}

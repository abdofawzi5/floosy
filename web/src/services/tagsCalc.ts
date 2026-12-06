// Pure rules of the Settings > Tags tab. No DOM, no network.
import type { Tag } from '../types/domain';
import { status, days, type RangeStatus } from './tagRangeCalc';

export type TagLinks = {
  categoryLinks: { category_id: string; tag_id: string; until: string | null }[];
  txTags: { tag_id: string }[];
  accTags: { tag_id: string }[];
};
export type TagUsage = { tx: number; cat: number; acc: number };
export type TagRangeRow = { id: string; tag_id: string; since: string; until: string };

/** How many transactions, categories and accounts carry each tag. A category link that ended on or before `today` does not count. */
export function tagUsage(links: TagLinks, today: string): Map<string, TagUsage> {
  const out = new Map<string, TagUsage>();
  const at = (id: string): TagUsage => {
    const u = out.get(id) ?? { tx: 0, cat: 0, acc: 0 };
    out.set(id, u);
    return u;
  };
  links.txTags.forEach((r) => { at(r.tag_id).tx += 1; });
  links.accTags.forEach((r) => { at(r.tag_id).acc += 1; });
  const cats = new Map<string, Set<string>>();
  links.categoryLinks.filter((l) => !l.until || l.until > today).forEach((l) => cats.set(l.tag_id, (cats.get(l.tag_id) ?? new Set()).add(l.category_id)));
  cats.forEach((set, id) => { at(id).cat = set.size; });
  return out;
}

/** Enabled tags first; otherwise the stored order. */
export const sortTags = (tags: readonly Tag[]): Tag[] => [...tags].sort((a, b) => Number(a.disabled) - Number(b.disabled));

export type NameCheck = { en: boolean; ar: boolean };
/** Each name must be 1 to 40 characters once trimmed. */
export const checkNames = (en: string, ar: string): NameCheck => ({ en: en.trim().length > 0 && en.trim().length <= 40, ar: ar.trim().length > 0 && ar.trim().length <= 40 });

/** Day count and now/upcoming/past for a tag's range. */
export const rangeFacts = (r: { since: string; until: string }, today: string): { count: number; status: RangeStatus } => ({ count: days(r.since, r.until), status: status(r, today) });

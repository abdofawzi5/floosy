// Pure helpers for one check-in card: what the owner set by hand, what changed, and how to undo it.
import type { Transaction } from '../types/domain';

/** The columns a check-in card reads, with the view's nulls removed. */
export interface CheckinRow {
  id: string;
  occurred_at: string;
  kind: string;
  currency: string;
  amount: number;
  amount_egp: number | null;
  merchant_id: string | null;
  description: string | null;
  category_id: string;
  category_override: string | null;
  tag_ids: string[];
  inherited_tag_ids: string[];
  worth_it: boolean | null;
}
/** The fields a save can change. */
export type RowPatch = Pick<CheckinRow, 'category_id' | 'category_override' | 'tag_ids' | 'inherited_tag_ids' | 'worth_it'>;
export type TxFields = { category_override?: string | null; worth_it?: boolean | null };

type PatchSource = Pick<Transaction, 'category_id' | 'category_override' | 'tag_ids' | 'inherited_tag_ids' | 'worth_it'>;
export const toPatch = (r: PatchSource): RowPatch => ({
  category_id: r.category_id ?? 'uncategorised', category_override: r.category_override,
  tag_ids: r.tag_ids ?? [], inherited_tag_ids: r.inherited_tag_ids ?? [], worth_it: r.worth_it,
});

/** Rows without id, time or kind cannot be a card. */
export function toCheckinRow(r: PatchSource & Pick<Transaction, 'id' | 'occurred_at' | 'kind' | 'currency' | 'amount' | 'amount_egp' | 'merchant_id' | 'description'>): CheckinRow | null {
  if (r.id == null || r.occurred_at == null || r.kind == null) return null;
  return { id: r.id, occurred_at: r.occurred_at, kind: r.kind, currency: r.currency ?? 'EGP', amount: r.amount ?? 0, amount_egp: r.amount_egp,
    merchant_id: r.merchant_id, description: r.description, ...toPatch(r) };
}

/** Tags the owner set by hand (not inherited from the category). */
export function handTags(r: Pick<RowPatch, 'tag_ids' | 'inherited_tag_ids'>): Set<string> {
  const inherited = new Set(r.inherited_tag_ids);
  return new Set(r.tag_ids.filter((id) => !inherited.has(id)));
}

export interface Snapshot { override: string | null; worth: boolean | null; tags: Set<string> }
export const snapshotOf = (r: RowPatch): Snapshot => ({ override: r.category_override, worth: r.worth_it, tags: handTags(r) });

export function hasChanged(s: Snapshot, r: RowPatch): boolean {
  const now = handTags(r);
  return s.override !== r.category_override || s.worth !== r.worth_it || now.size !== s.tags.size || [...now].some((id) => !s.tags.has(id));
}

/** What to write so the row goes back to its snapshot. */
export function undoPlan(s: Snapshot, r: RowPatch): { fields: TxFields; addTags: string[]; removeTags: string[] } {
  const fields: TxFields = {};
  if (s.override !== r.category_override) fields.category_override = s.override;
  if (s.worth !== r.worth_it) fields.worth_it = s.worth;
  const now = handTags(r);
  return { fields, addTags: [...s.tags].filter((id) => !now.has(id)), removeTags: [...now].filter((id) => !s.tags.has(id)) };
}

/** The one tag that differs between two selections. */
export function toggledTag(prev: ReadonlySet<string>, next: ReadonlySet<string>): { id: string; on: boolean } | null {
  for (const id of next) if (!prev.has(id)) return { id, on: true };
  for (const id of prev) if (!next.has(id)) return { id, on: false };
  return null;
}

/** Refunds count against the week. */
export const signedAmountEgp = (r: Pick<CheckinRow, 'kind' | 'amount' | 'amount_egp'>): number => {
  const v = Number(r.amount_egp ?? r.amount);
  return r.kind === 'refund' ? -v : v;
};

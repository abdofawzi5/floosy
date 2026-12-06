// Bank (SMS) mode of the transaction form: the update record holds only what changed.
// Never amount, date, currency, merchant or bank_values. An empty rate input (pending, or cleared) sends no rate.
import type { Transaction } from '../types/domain';

const EDITABLE = ['kind', 'account_id', 'description', 'category_override', 'note'] as const;
export type BankFields = Pick<Transaction, (typeof EDITABLE)[number]>;
export type BankRecord = Partial<BankFields> & { fx_rate?: number | null; fx_source?: string | null };
export type RatePart = { fx_rate?: number | null; fx_source?: string | null };

export function bankRecord(full: BankFields, row: BankFields, ratePart: RatePart, rateSame: boolean): BankRecord {
  const rec: BankRecord = {};
  for (const k of EDITABLE) if (full[k] !== (row[k] ?? null)) Object.assign(rec, { [k]: full[k] });
  if (!rateSame && ratePart.fx_rate != null) Object.assign(rec, ratePart);
  return rec;
}

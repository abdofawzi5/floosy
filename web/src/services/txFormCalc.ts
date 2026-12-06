// Pure logic of the add/edit transaction dialog: form state, kind/account pairing, validation, the save record. No DOM, no fetching.
import type { Database, Json } from '../types/database';
import type { Category } from '../types/domain';
import { cairoDay, cairoNoon } from './format';
import { ADD_ID, FORM_PREFIX } from './txDialogIds';
import { categoryOptions, type CategoryOption } from './referenceHelpers';

type Tx = Database['public']['Tables']['transactions'];
export type TxInsert = Tx['Insert'];
export type TxUpdate = Tx['Update'];
/** The columns the form reads, plus the ids of the tags on the row. */
export type TxFormRow = Pick<Tx['Row'], 'id' | 'source' | 'occurred_at' | 'amount' | 'description' | 'category_override' | 'note' | 'kind' | 'currency' | 'account_id' | 'merchant_id' | 'fx_rate' | 'fx_source' | 'bank_values' | 'hidden'> & { tag_ids: string[] };

export const KINDS = ['charge', 'refund', 'cash_expense', 'salary', 'xfer_in', 'xfer_out', 'atm', 'card_payment'] as const;
export type Kind = (typeof KINDS)[number] | 'declined';
export const isKind = (k: string): k is Kind => k === 'declined' || (KINDS as readonly string[]).includes(k);
/** Spending kinds need a spending category; the others may leave it empty. */
export const SPENDING: readonly string[] = ['charge', 'refund', 'cash_expense'];
/** An SMS row is never a cash expense, and may be declined. */
export const BANK_KINDS: readonly string[] = [...KINDS.filter((k) => k !== 'cash_expense'), 'declined'];

// Limits match the columns: amount numeric(14,2), fx_rate numeric(18,8).
const AMOUNT = /^\d{1,12}(\.\d{1,2})?$/;
export const RATE = /^\d{1,10}(\.\d{1,8})?$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const clean = (s: string): string => s.replace(/,/g, '').trim();

export type CurChoice = 'EGP' | 'USD' | 'OTHER';
export type FormState = {
  kind: string; acct: string | null; cur: CurChoice; code: string; amount: string; day: string; rate: string;
  what: string; merchant: string; cat: string; note: string; tags: ReadonlySet<string>;
};
export type Prefill = { amount: string; day: string; what: string };

/** What the bank's SMS said, per field. A key is present only when the owner changed that field. */
export type BankValues = { kind?: string; account_id?: string | null; description?: string | null; fx_rate?: number; fx_source?: string };
/** bank_values is untyped JSON: keep only the known keys with the right type. */
export function parseBankValues(json: Json | undefined): BankValues {
  if (json === null || json === undefined || typeof json !== 'object' || Array.isArray(json)) return {};
  const out: BankValues = {};
  const { kind, account_id: acct, description: desc, fx_rate: fx, fx_source: src } = json;
  if (typeof kind === 'string') out.kind = kind;
  if ('account_id' in json && (acct === null || typeof acct === 'string')) out.account_id = acct;
  if ('description' in json && (desc === null || typeof desc === 'string')) out.description = desc;
  if (typeof fx === 'number') out.fx_rate = fx;
  if (typeof src === 'string') out.fx_source = src;
  return out;
}

export const rowDay = (ts: string): string => cairoDay(new Date(ts));

export function initialForm(row: TxFormRow | null, prefill: Prefill | null, today: string, tags?: ReadonlySet<string>): FormState {
  const cur = row?.currency ?? 'EGP';
  return {
    kind: row?.kind ?? 'cash_expense', acct: row ? row.account_id : 'cash',
    cur: cur === 'EGP' || cur === 'USD' ? cur : 'OTHER', code: cur === 'EGP' || cur === 'USD' ? '' : cur,
    amount: row ? Number(row.amount).toFixed(2) : prefill ? Number(prefill.amount).toFixed(2) : '',
    day: row ? rowDay(row.occurred_at) : prefill?.day ?? today,
    rate: row?.fx_rate != null ? String(Number(row.fx_rate)) : '',
    what: row?.description ?? prefill?.what ?? '', merchant: row?.merchant_id ?? '', cat: row?.category_override ?? '', note: row?.note ?? '',
    tags: tags ?? new Set(row?.tag_ids ?? []),
  };
}

export const curCode = (f: Pick<FormState, 'cur' | 'code'>): string => (f.cur === 'OTHER' ? f.code.trim().toUpperCase() : f.cur);
/** Typing USD under Other takes the USD path. */
export const isUsd = (f: Pick<FormState, 'cur' | 'code'>): boolean => curCode(f) === 'USD';
export const isSpend = (kind: string, bank: boolean): boolean => !bank && SPENDING.includes(kind);

export type PairNote = 'p_cash' | 'p_kind' | 'p_clear' | 'p_exp' | '';
/** Cash expense and the Cash account go together. Picking one moves the other and says so. */
export function pickKind(f: FormState, kind: string): { next: FormState; note: PairNote } {
  if (kind === 'cash_expense' && f.acct !== 'cash') return { next: { ...f, kind, acct: 'cash' }, note: 'p_cash' };
  if (kind !== 'cash_expense' && f.acct === 'cash') return { next: { ...f, kind, acct: null }, note: 'p_clear' };
  return { next: { ...f, kind }, note: '' };
}
export function pickAccount(f: FormState, acct: string): { next: FormState; note: PairNote } {
  if (acct === 'cash' && f.kind !== 'cash_expense') return { next: { ...f, acct, kind: 'cash_expense' }, note: 'p_kind' };
  if (acct !== 'cash' && f.kind === 'cash_expense') return { next: { ...f, acct, kind: 'charge' }, note: 'p_exp' };
  return { next: { ...f, acct }, note: '' };
}

const rateOk = (v: string): boolean => v === '' || (RATE.test(v) && Number(v) > 0);

export type FormField = 'kind' | 'acct' | 'code' | 'amount' | 'day' | 'rate' | 'what' | 'cat' | 'note' | 'merchant';
export type FormErrorKey = 'e_kind' | 'e_acct' | 'e_code' | 'e_amount' | 'e_date' | 'e_rate' | 'e_what' | 'e_cat';
export type FormErrors = Partial<Record<FormField, FormErrorKey>>;

/** Inline errors by field; empty when valid. A bank row's amount, date, currency are locked, so they are not checked. */
export function validateForm(f: FormState, bank: boolean, today: string): FormErrors {
  const e: FormErrors = {};
  const c = curCode(f), a = clean(f.amount), what = f.what.trim();
  if (!f.kind) e.kind = 'e_kind';
  if (!bank && !f.acct) e.acct = 'e_acct';
  if (!bank) {
    if (f.cur === 'OTHER' && !(/^[A-Z]{3}$/.test(c) && c !== 'EGP')) e.code = 'e_code';
    if (!(AMOUNT.test(a) && Number(a) > 0)) e.amount = 'e_amount';
    if (!(DAY.test(f.day) && f.day <= today)) e.day = 'e_date';
  }
  if (f.cur !== 'EGP' && !rateOk(clean(f.rate))) e.rate = 'e_rate';
  if (what.length > 120 || (!bank && what.length === 0)) e.what = 'e_what';
  if (isSpend(f.kind, bank) && !f.cat) e.cat = 'e_cat';
  return e;
}

/** The EGP amount a typed rate gives, rounded to 2 decimals; null when the amount or rate is not valid. */
export function egpPreview(f: FormState): number | null {
  const v = clean(f.rate), a = clean(f.amount);
  return f.cur !== 'EGP' && v !== '' && rateOk(v) && AMOUNT.test(a) ? Math.round(Number(a) * Number(v) * 100) / 100 : null;
}

export type RateState = 'by_hand' | 'online' | 'pending';
/** How the rate chip reads: typed by hand, the online one left as it was saved, or still waiting. */
export function rateState(f: FormState, row: TxFormRow | null): RateState {
  const v = clean(f.rate);
  if (v === '' || !rateOk(v)) return 'pending';
  return row?.fx_source === 'api' && Number(v) === Number(row.fx_rate) && curCode(f) === row.currency ? 'online' : 'by_hand';
}

/** The update of an SMS row holds only what changed. Never amount, date, currency, merchant or bank_values. An empty rate sends none. */
export function bankRecord(full: TxUpdate, row: TxFormRow, ratePart: Pick<TxUpdate, 'fx_rate' | 'fx_source'>, rateSame: boolean): TxUpdate {
  const rec: TxUpdate = {};
  const same = (k: 'kind' | 'account_id' | 'description' | 'category_override' | 'note') => full[k] === (row[k] ?? null);
  if (!same('kind')) rec.kind = full.kind;
  if (!same('account_id')) rec.account_id = full.account_id;
  if (!same('description')) rec.description = full.description;
  if (!same('category_override')) rec.category_override = full.category_override;
  if (!same('note')) rec.note = full.note;
  if (!rateSame && ratePart.fx_rate != null) Object.assign(rec, ratePart);
  return rec;
}

/** A new row: all fields. */
export function insertRecord(f: FormState): TxInsert {
  const c = curCode(f), rv = clean(f.rate);
  return {
    source: 'manual', bank: 'manual', // the DB trigger sets the real bank from the account
    kind: f.kind, account_id: f.acct, currency: c, amount: Number(clean(f.amount)), occurred_at: cairoNoon(f.day),
    description: f.what.trim() || null, merchant_id: f.merchant || null, category_override: f.cat || null, note: f.note.trim() || null,
    ...(c !== 'EGP' && rv ? { fx_rate: Number(rv), fx_source: 'manual' } : {}),
  };
}

/** An edit of an existing row: only what differs from the saved row (an SMS row follows the bank rules). Empty = nothing to write. */
export function updateRecord(f: FormState, row: TxFormRow): TxUpdate {
  const c = curCode(f), rv = clean(f.rate);
  const full: TxUpdate = {
    kind: f.kind, account_id: f.acct, currency: c, amount: Number(clean(f.amount)),
    description: f.what.trim() || null, merchant_id: f.merchant || null, category_override: f.cat || null, note: f.note.trim() || null,
  };
  const ratePart = c === 'EGP' || !rv ? { fx_rate: null, fx_source: null } : { fx_rate: Number(rv), fx_source: 'manual' };
  const rateSame = c === row.currency && (ratePart.fx_rate ?? null) === (row.fx_rate == null ? null : Number(row.fx_rate));
  if (row.source === 'sms') return bankRecord(full, row, ratePart, rateSame);
  const rec: TxUpdate = {};
  for (const k of ['kind', 'account_id', 'currency', 'description', 'merchant_id', 'category_override', 'note'] as const) {
    if (full[k] !== (row[k] ?? null)) Object.assign(rec, { [k]: full[k] });
  }
  if (full.amount !== Number(row.amount)) rec.amount = full.amount;
  if (f.day !== rowDay(row.occurred_at)) rec.occurred_at = cairoNoon(f.day);
  if (!rateSame) Object.assign(rec, ratePart);
  return rec;
}

/** Tags to add and to remove to get from the saved set to the wanted one. */
export const tagDiff = (have: ReadonlySet<string>, want: ReadonlySet<string>): { add: string[]; del: string[] } =>
  ({ add: [...want].filter((x) => !have.has(x)), del: [...have].filter((x) => !want.has(x)) });

// Dialog ids: `transaction-add` (cash expense), `transaction-add:<amount>:<day>` (cash check prefill), `transaction-form:<id>` (edit).
export const addPrefillId = (amount: number, day: string): string => `${ADD_ID}:${amount.toFixed(2)}:${day}`;
export type FormTarget = { id: string | null; prefill: { amount: string; day: string } | null };
/** What a dialog id asks the form to open; null when it is not a form id. A prefill with a bad amount or day is ignored. */
export function parseFormDialog(dialog: string | null): FormTarget | null {
  if (!dialog) return null;
  if (dialog.startsWith(FORM_PREFIX)) return { id: dialog.slice(FORM_PREFIX.length), prefill: null };
  if (dialog !== ADD_ID && !dialog.startsWith(`${ADD_ID}:`)) return null;
  const [, amount = '', day = ''] = dialog.split(':');
  return { id: null, prefill: AMOUNT.test(amount) && DAY.test(day) ? { amount, day } : null };
}

/** Category choices for a kind, and the value to show: the saved one is kept when it is listed or was already on the row. */
export function categoryChoices(cats: readonly Category[], spend: boolean, bank: boolean, cat: string, savedCat: string | null): { options: CategoryOption[]; value: string } {
  const options = categoryOptions(cats, savedCat, !(spend || bank));
  const known = cats.find((c) => c.id === cat);
  if (!cat || !known) return { options, value: '' };
  if (options.some((o) => o.value === cat)) return { options, value: cat };
  if (savedCat !== cat) return { options, value: '' };
  return { options: [...options, { value: known.id, label: known.name, labelAr: known.name_ar || known.name, icon: known.icon, color: known.color, colorHex: known.color_hex }], value: cat };
}

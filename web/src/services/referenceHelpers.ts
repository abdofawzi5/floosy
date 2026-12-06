import type { Category, MerchantRef, Rate } from '../types/domain';

export type Lang = 'en' | 'ar';
type Named = { name: string; name_ar?: string | null; disabled?: boolean | null };

// marked: add "(disabled)" for filter lists.
export const name = (item: Named, lang: Lang, marked = false): string => {
  const n = (lang === 'ar' && item.name_ar) || item.name;
  return marked && item.disabled ? `${n} (${lang === 'ar' ? 'معطّل' : 'disabled'})` : n;
};

// A row keeps its current value (keepId) even when that item is disabled.
export const pickable = <T extends { id: string; disabled?: boolean | null }>(list: readonly T[], keepId?: string | null): T[] =>
  list.filter((i) => !i.disabled || i.id === keepId);

export const userCategories = (categories: readonly Category[]): Category[] =>
  categories.filter((c) => (c.type === 'expense' || c.type === 'installment') && c.id !== 'uncategorised');

export type CategoryOption = { value: string; label: string; labelAr: string; icon: string | null; color: number | null; colorHex: string | null };

// all: also list transfer, income and cash categories (for flow rows such as a transfer or card payment).
export const categoryOptions = (categories: readonly Category[], keepId?: string | null, all = false): CategoryOption[] =>
  pickable(all ? categories.filter((c) => c.id !== 'uncategorised') : userCategories(categories), keepId).map((c) => ({
    value: c.id, label: c.name, labelAr: c.name_ar || c.name, icon: c.icon, color: c.color, colorHex: c.color_hex,
  }));

// Owner-facing merchant name: display_name, else the id.
export const merchantName = (merchants: readonly MerchantRef[], id: string | null | undefined): string =>
  id ? merchants.find((m) => m.id === id)?.display_name?.trim() || id : '';

type AccountRef = { id: string; label?: string | null };
// The one account display name: its label, else "Cash"/"نقدي" for the cash account, else the id.
export const accountName = (account: AccountRef | string | null | undefined, accounts: readonly AccountRef[], lang: Lang): string => {
  const id = typeof account === 'string' ? account : account?.id;
  if (!id) return '';
  const found = typeof account === 'object' && account ? account : accounts.find((x) => x.id === id);
  return found?.label?.trim() || (id === 'cash' ? (lang === 'ar' ? 'نقدي' : 'Cash') : id);
};

// The one row title: the row's own description, else the merchant's name. Neither: ''.
export const rowLabel = (row: { description?: string | null; merchant_id?: string | null }, merchants: readonly MerchantRef[]): string =>
  row.description?.trim() || merchantName(merchants, row.merchant_id);

export const defaultCurrency = (settings: { default_currency: string } | null | undefined): string => settings?.default_currency ?? 'EGP';

export const monthRate = (rates: readonly Rate[], month: string): Rate | undefined => rates.find((r) => r.month === month);

// True once the settings row exists (the features column is part of the generated types).
export const flagsAvailable = (settings: unknown): boolean => settings != null;

// Name of the palette token (--pal-1..10) for a colour index, or the grey token. A custom hex wins and is returned as is.
export const palVar = (index: number | null | undefined, hex?: string | null): string =>
  hex || (index == null ? 'var(--gray)' : `var(--pal-${index + 1})`);

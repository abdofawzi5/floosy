// Shared lookups and pickers, loaded once and cached until invalidate(). Disabled-item rules live here.
import { db } from './api.js';

let cache = null;
let inflight = null;
export const invalidate = () => { cache = null; };
addEventListener('floosy:data-changed', invalidate);

const get = async q => { const { data, error } = await q; if (error) throw new Error(error.message); return data; };

export async function load() {
  if (cache) return cache;
  // Share one request when several screens call load() together; a failure is not cached.
  inflight ??= Promise.all([
    get(db.from('categories').select('*')), get(db.from('tags').select('*')), get(db.from('accounts').select('*')),
    get(db.from('settings').select('*').maybeSingle()), get(db.from('v_month_rates').select('*')),
    get(db.from('merchants').select('id, display_name')), // never logo_data: too heavy for every screen
  ]).then(([categories, tags, accounts, settings, rates, merchants]) => (cache = { categories, tags, accounts, settings, rates, merchants }))
    .finally(() => { inflight = null; });
  return inflight;
}

export const category = id => cache?.categories.find(c => c.id === id);
// Owner-facing merchant name: display_name, else the id. Callers render it with textContent.
export const merchantName = id =>
  id ? cache?.merchants.find(m => m.id === id)?.display_name?.trim() || id : '';
export const tag = id => cache?.tags.find(t => t.id === id);

// marked: add "(disabled)" for filter lists.
export const name = (item, lang, marked = false) => {
  const n = (lang === 'ar' && item.name_ar) || item.name;
  return marked && item.disabled ? `${n} (${lang === 'ar' ? 'معطّل' : 'disabled'})` : n;
};

// hex (custom #RRGGBB) wins; else c = 0..9 index into --pal-1..10; else grey.
export const palVar = (c, hex) => hex || (c == null ? 'var(--gray)' : `var(--pal-${c + 1})`);

// A row keeps its current value (keepId) even when that item is disabled.
export const pickable = (list, keepId) => list.filter(i => !i.disabled || i.id === keepId);

export const userCategories = () =>
  (cache?.categories ?? []).filter(c => (c.type === 'expense' || c.type === 'installment') && c.id !== 'uncategorised');

export const defaultCurrency = () => cache?.settings?.default_currency ?? 'EGP';
export const monthRate = month => cache?.rates.find(r => r.month === month);

// Shared lookups and pickers, loaded once and cached until invalidate(). Disabled-item rules live here.
import { db } from './api.js';
import { lang } from './i18n.js';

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
    get(db.from('merchants').select('id, display_name, category_id')), // never logo_data: too heavy for every screen
  ]).then(([categories, tags, accounts, settings, rates, merchants]) => (cache = { categories, tags, accounts, settings, rates, merchants }))
    .finally(() => { inflight = null; });
  return inflight;
}

export const category = id => cache?.categories.find(c => c.id === id);
// Owner-facing merchant name: display_name, else the id. Callers render it with textContent.
export const merchantName = id =>
  id ? cache?.merchants.find(m => m.id === id)?.display_name?.trim() || id : '';
// The one account display name: its label, else "Cash"/"نقدي" for the cash account, else the id. Callers render it with textContent.
export const accountName = a => {
  const id = a?.id ?? a;
  if (!id) return '';
  const label = (a?.id ? a : cache?.accounts.find(x => x.id === id))?.label?.trim();
  return label || (id === 'cash' ? (lang() === 'ar' ? 'نقدي' : 'Cash') : id);
};
// The one row title: the row's own description, else the merchant's name (or bank descriptor). No merchant and no description: ''.
export const rowLabel = row => row.description?.trim() || merchantName(row.merchant_id);
// Newest bank (non-manual) row's date, for the "Latest bank SMS" cue; null if none or the read fails.
export const latestBankSms = () => db.from('v_transactions').select('occurred_at').neq('source', 'manual').order('occurred_at', { ascending: false }).limit(1)
  .then(r => r.data?.[0]?.occurred_at?.slice(0, 10) ?? null, () => null);
export const merchants = () => cache?.merchants ?? [];
export const tags = () => cache?.tags ?? [];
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

// The one category-to-combobox-option mapping. keepId stays listed even when disabled.
// all: also list transfer, income and cash categories (for flow rows such as a transfer or card payment).
export const categoryOptions = (keepId, all = false) =>
  pickable(all ? (cache?.categories ?? []).filter(c => c.id !== 'uncategorised') : userCategories(), keepId).map(c => ({ value: c.id, label: c.name, labelAr: c.name_ar || c.name, icon: c.icon, color: c.color, colorHex: c.color_hex }));

export const defaultCurrency = () => cache?.settings?.default_currency ?? 'EGP';
export const monthRate = month => cache?.rates.find(r => r.month === month);

// Feature flags: the only list of flags (the Settings > Features panel renders it). Keys match valid_features() in migration 012.
export const FLAGS = {
  checkin: { name: { en: 'Weekly check-in', ar: 'المراجعة الأسبوعية' }, desc: { en: 'A short weekly review of your spending, with a streak.', ar: 'مراجعة أسبوعية قصيرة لمصروفك، مع سلسلة أسابيع.' } },
  worth_it: { name: { en: 'Worth it?', ar: 'هل تستحق؟' }, desc: { en: 'Mark a purchase as worth it or not, and see the totals.', ar: 'علّم المشتريات بأنها تستحق أو لا، وشاهد الإجماليات.' } },
  letter: { name: { en: 'Monthly letter', ar: 'رسالة الشهر' }, desc: { en: 'A short written summary of the month, shown on the 1st.', ar: 'ملخص مكتوب قصير للشهر، يظهر في أول الشهر.' } },
  sub_watch: { name: { en: 'Subscription watch', ar: 'مراقبة الاشتراكات' }, desc: { en: 'Flags price rises and subscriptions that look stopped.', ar: 'ينبّه إلى ارتفاع الأسعار والاشتراكات التي يبدو أنها توقفت.' } },
  cash_check: { name: { en: 'Cash check', ar: 'مراجعة النقد' }, desc: { en: 'Compares cash you logged with cash you withdrew.', ar: 'يقارن النقد الذي سجلته بما سحبته.' } },
  fees: { name: { en: 'Bank fees', ar: 'رسوم البنك' }, desc: { en: 'Shows fees and charges apart from your spending.', ar: 'يعرض الرسوم والعمولات بمعزل عن مصروفك.' } },
  usd_view: { name: { en: 'US dollar view', ar: 'العرض بالدولار' }, desc: { en: 'Lets you show totals in US dollars using the saved monthly rates.', ar: 'يتيح عرض الإجماليات بالدولار بأسعار الأشهر المحفوظة.' } },
  trip_tags: { name: { en: 'Trip tags', ar: 'وسوم الرحلات' }, desc: { en: 'Groups travel spending under a trip tag with its own total.', ar: 'يجمع مصروف السفر تحت وسم رحلة له إجماليه.' } },
  heatmap: { name: { en: 'Spending heatmap', ar: 'خريطة الإنفاق' }, desc: { en: 'A calendar that shades busy spending days.', ar: 'تقويم يظلّل أيام الإنفاق المرتفع.' } },
  left_today: { name: { en: 'Left today', ar: 'المتبقي اليوم' }, desc: { en: 'Shows how much you can still spend today within budget.', ar: 'يعرض كم تستطيع إنفاقه اليوم ضمن الميزانية.' } },
  unusual_spend: { name: { en: 'Unusual spending', ar: 'إنفاق غير معتاد' }, desc: { en: 'Points out categories that are well above their usual level for this point in the month. Needs 2 months of history.', ar: 'ينبّه إلى التصنيفات التي ارتفعت كثيرًا عن مستواها المعتاد في هذه المرحلة من الشهر. يحتاج إلى شهرين من السجل.' } },
  cash_shortcut: { name: { en: 'Cash shortcut', ar: 'اختصار النقد' }, desc: { en: 'A quick “Add cash expense” button on every screen.', ar: 'زر سريع «إضافة مصروف نقدي» في كل شاشة.' } },
};

// Sync, after load(). A missing value, row or column (before migration 012) = off. An unknown key is a coding error.
export function isOn(key) {
  if (!(key in FLAGS)) throw new Error(`Unknown feature flag: ${key}`);
  return cache?.settings?.features?.[key] === true;
}
// True once migration 012 is live (settings has the column).
export const flagsAvailable = () => !!cache?.settings && 'features' in cache.settings;

// The charge transactions that carry a subscription link, plus ones marked "Not a subscription" (null link, source manual/claude) (what matchLinks needs as its 3rd argument).
// shortcut: PostgREST caps rows (default 1000); newest are kept, so last charge is right, but a link whose only charges are older than the cap reads as "no charge". Upgrade to a per-link newest-charge view if that happens.
export const linkedCharges = () => db.from('v_transactions').select('id, merchant_id, occurred_at, currency, amount, kind, subscription_link_id, subscription_link_source')
  .eq('kind', 'charge').or('subscription_link_id.not.is.null,subscription_link_source.in.(manual,claude)').order('occurred_at', { ascending: false }).limit(5000);

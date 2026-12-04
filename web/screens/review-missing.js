// Review "what's missing": loads every case (238) and draws cards B D E F G; each item asks one question in the shared dialog (239).
// Case A stays in review.js (inline category tools). Design: docs/design/subs-review-missing.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, monthLabel, cairoMonth } from '../format.js';
import { toast, dataChanged, card, avatar, listRow, chargesButton } from '../ui.js';
import { merchantName, linkedCharges } from '../data.js';
import { open as openCharges } from '../dialogs/subscription-charges.js';
import { open as ask } from '../dialogs/ask-one.js';
import { open as openLink } from '../dialogs/subscription-link.js';
import { missing, badgeCount, REVIEW_FROM } from './review-missing-calc.js';
import { amountSuggestions } from './sub-amount-suggest-calc.js';
import { suggestCard } from './sub-amount-suggest.js';

const T = {
  en: { chg_x: 'Show charges of {n}', ask: 'Ask one by one', save_dom: 'Save website', empty_dom: 'Enter the website, or Skip.', saved: 'Saved', done: 'All done in this group.', of: '{i} of {n}',
    t_B: 'Needs a website', w_B: 'Without a website there is no logo.', q_B: 'What is the website of {n}?',
    h_B: 'Only this website name leaves your Mac, to fetch the logo. Nothing about your spending is sent.', l_dom: 'Website',
    t_D: 'Not linked to an app', w_D: 'These look like subscriptions. Link them to an app.', q_D: 'Is {n} a subscription? Which app?', h_D: 'Not linked to an app yet.', yes: 'Yes, link it',
    t_E: 'Price changed', w_E: 'The bank charges more or less than your plan.', q_E: '{n} now charges {a}. Update the plan price?', h_E: 'Plan price is {p}.', upd: 'Update to {a}',
    t_F: 'Needs a billing cycle', w_F: 'Left out of your monthly cost until set.', q_F: 'How often is {n} billed?', h_F: 'Pick the cycle you pay on.', save_cyc: 'Save cycle', pick_cyc: 'Pick how often it is billed.', l_cyc: 'Billing cycle',
    t_G: 'Needs a US dollar rate', w_G: 'Charges in US dollars wait for this rate.', q_G: 'What was the US dollar rate in {m}?', h_G: '{n} charges in US dollars wait for this rate.', save_rate: 'Save rate',
    l_rate: 'Egyptian pounds for 1 US dollar', bad_rate: 'Enter a number above 0, like 48.50.', charges: '{n} charges', now_plan: 'Now {a}, plan {p}', Weekly: 'Weekly', Monthly: 'Monthly', Quarterly: 'Quarterly', 'Half-yearly': 'Half-yearly', Yearly: 'Yearly' },
  ar: { chg_x: 'عرض خصومات {n}', ask: 'اسألني واحدًا واحدًا', save_dom: 'حفظ الموقع', empty_dom: 'اكتب اسم الموقع أو اضغط تخطي.', saved: 'تم الحفظ', done: 'انتهى كل شيء في هذه المجموعة.', of: '{i} من {n}',
    t_B: 'يحتاج موقعًا', w_B: 'بدون موقع لا يوجد شعار.', q_B: 'ما موقع {n}؟',
    h_B: 'اسم الموقع فقط يغادر جهازك لجلب الشعار. لا يُرسل شيء عن إنفاقك.', l_dom: 'الموقع',
    t_D: 'غير مرتبط بتطبيق', w_D: 'تبدو كاشتراكات. اربطها بتطبيق.', q_D: 'هل {n} اشتراك؟ أي تطبيق؟', h_D: 'غير مرتبط بتطبيق بعد.', yes: 'نعم، اربطه',
    t_E: 'تغيّر السعر', w_E: 'البنك يخصم أكثر أو أقل من خطتك.', q_E: '{n} يخصم الآن {a}. هل تحدّث سعر الخطة؟', h_E: 'سعر الخطة {p}.', upd: 'تحديث إلى {a}',
    t_F: 'يحتاج دورة فوترة', w_F: 'خارج تكلفتك الشهرية حتى تحددها.', q_F: 'كل كم يُفوتر {n}؟', h_F: 'اختر دورة الدفع.', save_cyc: 'حفظ الدورة', pick_cyc: 'اختر دورة الفوترة.', l_cyc: 'دورة الفوترة',
    t_G: 'يحتاج سعر الدولار', w_G: 'الرسوم بالدولار تنتظر هذا السعر.', q_G: 'ما سعر الدولار في {m}؟', h_G: '{n} رسوم بالدولار تنتظر هذا السعر.', save_rate: 'حفظ السعر',
    l_rate: 'جنيه مصري لكل 1 دولار', bad_rate: 'اكتب رقمًا أكبر من 0، مثل 48.50.', charges: '{n} رسوم', now_plan: 'الآن {a}، الخطة {p}', Weekly: 'أسبوعي', Monthly: 'شهري', Quarterly: 'ربع سنوي', 'Half-yearly': 'نصف سنوي', Yearly: 'سنوي' },
};
const tr = (k, v) => t(T, k, v);
const CYCLES = ['Weekly', 'Monthly', 'Quarterly', 'Half-yearly', 'Yearly'];
const cash = (n, cur) => money(n, /^[A-Z]{3}$/.test(cur) ? cur : 'EGP', lang());
const must = r => { if (r.error) throw r.error; };
const nameOf = r => r.link?.name || merchantName(r.merchant_id ?? r.id);

// One round of reads for every case. -> { review: v_review rows (case A), groups: missing() result }. Throws on any read error.
export async function loadMissing() {
  const [rv, sb, lk, rt, fx, ln] = await Promise.all([db.from('v_review').select('*'), db.from('subscriptions').select('*'), db.from('subscription_links').select('*'),
    db.from('v_transactions').select('occurred_at,rate_pending').eq('rate_pending', true), db.from('fx_rates').select('month').eq('currency', 'USD'), linkedCharges()]);
  [rv, sb, lk, rt, fx, ln].forEach(must);
  const have = new Set(fx.data.map(x => String(x.month).slice(0, 7)));
  const ratePending = rt.data.filter(x => x.rate_pending && !have.has(cairoMonth(x.occurred_at)));
  const groups = missing({ review: rv.data, subs: sb.data, links: lk.data, ratePending, linked: ln.data });
  const sugg = await loadSuggestions(lk.data);
  const at = groups.findIndex(g => g.case > 'D'); // H goes after D, before E F G
  if (sugg.length) groups.splice(at < 0 ? groups.length : at, 0, { case: 'H', items: sugg });
  return { review: rv.data, groups };
}
// Same-price suggestions (card H): auto-linked-nothing charges of merchants that have 2+ links. No request when there are none.
const PAGE = 1000;
async function loadSuggestions(links) {
  const count = new Map();
  for (const l of links) count.set(l.merchant_id, (count.get(l.merchant_id) || 0) + 1);
  const ids = [...count].filter(([, n]) => n > 1).map(([m]) => m);
  if (!ids.length) return [];
  const rows = [];
  for (let from = 0; ; from += PAGE) { // page past the PostgREST row cap; order by id keeps pages stable
    const r = await db.from('v_transactions').select('id,merchant_id,occurred_at,currency,amount,kind,subscription_link_id,subscription_link_source')
      .eq('subscription_link_source', 'auto').is('subscription_link_id', null).in('kind', ['charge', 'refund', 'declined']).in('merchant_id', ids).gte('occurred_at', REVIEW_FROM + 'T00:00:00+02:00').order('id').range(from, from + PAGE - 1);
    must(r); rows.push(...r.data);
    if (r.data.length < PAGE) break;
  }
  return amountSuggestions(links, rows).map(s => ({ ...s, linkCount: count.get(s.link.merchant_id) }));
}
export { badgeCount };

// Opens the ask dialog. A save re-renders the screen (async), which detaches the opener, so on close focus the new "Ask one by one" button of that case
// ([data-case]); if the group is gone, the first remaining one, else the heading. shortcut: polls up to 2s, no render signal exists.
export function askFrom(cfg, kind) {
  const old = document.body.querySelector(`[data-case="${kind}"]`);
  ask(cfg);
  document.getElementById('dlg').addEventListener('close', () => {
    let n = 0;
    const tick = setInterval(() => {
      const same = document.body.querySelector(`[data-case="${kind}"]`), el = same !== old && (same || (n >= 5 && (document.body.querySelector('[data-case]') || document.body.querySelector('h1'))));
      if (el || old?.isConnected && n >= 20 || ++n > 20) { clearInterval(tick); if (el) { if (el.tagName === 'H1') el.tabIndex = -1; el.focus(); } }
    }, 100);
  }, { once: true });
}

// Per case: row text, and the dialog config of one item. `walk()` gives the config for the next item.
const CASES = {
  B: { title: i => i.link.name, meta: i => i.link.plan || '', cfg: (i, next) => ({ question: tr('q_B', { n: i.link.name }), hint: tr('h_B'), control: 'domain', label: tr('l_dom'), saveLabel: tr('save_dom'),
    validate: v => (v ? '' : tr('empty_dom')), onSave: async v => must(await db.from('subscription_links').update({ app_domain: v }).eq('id', i.link.id)), next }) },
  D: { title: i => nameOf(i.row), meta: i => cash(i.row.amount, i.row.currency), cfg: (i, next) => {
    let linked = false; // "Yes" hands the shared dialog to the link form, so the walk stops there
    return { question: tr('q_D', { n: nameOf(i.row) }), hint: tr('h_D'), control: 'yesno', saveLabel: tr('yes'),
      onSave: () => { linked = true; setTimeout(() => openLink({ row: i.row })); }, onSkip: () => {}, next: () => !linked && next() };
  } },
  E: { title: i => nameOf(i.row), meta: i => tr('now_plan', { a: cash(i.row.amount, i.row.currency), p: cash(i.link.amount, i.link.currency) }), cfg: (i, next) => ({
    question: tr('q_E', { n: nameOf(i.row), a: cash(i.row.amount, i.row.currency) }), hint: tr('h_E', { p: cash(i.link.amount, i.link.currency) }), control: 'yesno',
    saveLabel: tr('upd', { a: cash(i.row.amount, i.row.currency) }), onSave: async () => must(await db.from('subscription_links').update({ amount: i.row.amount }).eq('id', i.link.id)), next }) },
  F: { title: i => nameOf(i.row), meta: i => cash(i.link?.amount ?? i.row.amount, i.link?.currency ?? i.row.currency), cfg: (i, next) => ({
    question: tr('q_F', { n: nameOf(i.row) }), hint: tr('h_F'), control: 'choice', label: tr('l_cyc'), options: CYCLES.map(c => ({ value: c, label: tr(c) })), saveLabel: tr('save_cyc'),
    validate: v => (v ? '' : tr('pick_cyc')), onSave: async v => must(await db.from('subscription_links').update({ cycle: v }).eq('id', i.link.id)), next }) },
  G: { title: i => monthLabel(i.month, lang()), meta: i => tr('charges', { n: i.count }), cfg: (i, next) => ({
    question: tr('q_G', { m: monthLabel(i.month, lang()) }), hint: tr('h_G', { n: i.count }), control: 'number', label: tr('l_rate'), saveLabel: tr('save_rate'),
    validate: v => (Number(v) > 0 ? '' : tr('bad_rate')),
    onSave: async v => must(await db.from('fx_rates').insert({ currency: 'USD', month: `${i.month}-01`, egp_per_unit: v, source: 'manual' })), next }) },
};

// The walk: item k's config; it knows the next one. A save tells the screen (it reloads) and toasts; the last one says the group is done.
function walk(kind, items, k) {
  const c = CASES[kind].cfg(items[k], () => (k + 1 < items.length ? walk(kind, items, k + 1) : null));
  const { onSave, next } = c;
  return { ...c, progress: items.length > 1 ? tr('of', { i: k + 1, n: items.length }) : '',
    onSave: async v => { const r = await onSave(v); if (r?.error || kind === 'D') return r; dataChanged(); toast(k + 1 === items.length ? tr('done') : tr('saved')); } , next };
}

// Cards for every group except A, in the approved order.
export const missingCards = groups => groups.filter(g => g.case !== 'A').map(({ case: kind, items }) => {
  if (kind === 'H') return suggestCard(items);
  const c = CASES[kind], at = k => () => askFrom(walk(kind, items, k), kind);
  return card({ title: tr(`t_${kind}`), action: h('span', { class: 'row' }, h('span', { class: 'chip', text: items.length }),
    h('button', { class: 'btn btn-ghost', type: 'button', 'data-case': kind, text: tr('ask'), on: { click: at(0) } })) },
  h('p', { class: 'small muted', text: tr(`w_${kind}`) }),
  h('ul', { class: 'list' }, ...items.map((it, k) => {
    const ask1 = listRow({ lead: avatar({ linkLogo: (it.link ?? it.row?.link)?.logo_data, name: c.title(it) }), title: h('bdi', { text: c.title(it) }),
      meta: c.meta(it) && h('bdi', { text: c.meta(it) }), end: ico('chev', 'chev'), label: c.title(it), onClick: at(k) }), r = it.row;
    return h('li', {}, r?.merchant_id ? h('div', { class: 'sub2' }, ask1, chargesButton({ label: tr('chg_x', { n: c.title(it) }),
      onClick: () => openCharges({ linkId: r.link?.id, merchantId: r.merchant_id, currency: r.currency, amount: r.amount, shared: r.shared, name: c.title(it) }) })) : ask1);
  })));
});

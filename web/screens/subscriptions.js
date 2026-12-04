// Subscriptions: one select plus the owner's links, split in the browser. A row opens the link dialog; the pencil edits the merchant.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, date, cairoToday } from '../format.js';
import { bidi, toast, stateLoading, stateEmpty, stateError, avatar, chipOf, categoryChip, listRow, chargesButton, moneyNode, pageHeader, card, notice, segmented, dataTable, groupBlock } from '../ui.js';
import { load, merchantName, isOn, latestBankSms, monthRate, category, linkedCharges } from '../data.js';
import { open as openMerchant } from '../dialogs/merchant-edit.js';
import { open as openCharges } from '../dialogs/subscription-charges.js';
import { open as openLink } from '../dialogs/subscription-link.js';
import { matchLinks, subCategory, groupByApp } from './sub-links-calc.js';
import { mountWatch } from './sub-watch.js';
import { STOPPED, FAILING, plan, costs, noCycle, yearlyBilled, renewing, priceUp, needsLook, daysUntil, aboutEgp } from './sub-summary-calc.js';

const T = {
  en: { title: 'Subscriptions', pay: 'What you pay', cur: 'Currency', mcost: 'Monthly cost', ycost: 'Yearly cost', usd_egp: 'US dollars in EGP', about: 'about {a}',
    bill_a: 'Billed yearly: ', bill_b: '. Monthly cost counts 1/12 of their yearly price; yearly cost counts them once.',
    left_out: 'Currencies are not added together. Subscriptions that probably stopped are left out.', no_cost: 'No active subscriptions.',
    d7: 'Renewing in the next 7 days', none_7: 'Nothing renews in the next 7 days.', a_month: 'a month', a_year: 'a year',
    look_n: '{n} subscriptions need a look', look_1: '1 subscription needs a look', show: 'Show them', f_all: 'All', f_look: 'Needs a look', f_label: 'Show subscriptions',
    stopped: 'Probably stopped', failing: 'Failing (declined)', none_look: 'Nothing needs a look.', empty: 'No subscriptions found',
    empty_b: 'Repeating charges are found automatically after a sync.', month: '/ month', year: '/ year',
    in_days: 'in {n} days', tomorrow: 'tomorrow', today: 'today', none_all: 'No subscriptions.', edit_x: 'Edit {n}', ren_x: 'Rename {n}',
    edit_t: 'Rename merchant', chg_x: 'Show charges of {n}', now_look: 'Showing the {n} that need a look', now_all: 'Showing all subscriptions', left_cyc: 'Left out, no billing cycle yet: ', saved: 'Saved', add: 'Add subscription', link_x: 'Link {n} to an app', renews: 'Renews {d}', wait: 'Waiting for the first charge',
    lastc: 'Last linked charge {a}', lastd: 'Last charge {a} · {d}', lastp: 'Last paid {d}', c_none: 'No charge seen yet', c_diff: 'Price differs from plan', c_unl: 'Not linked to a subscription',
    Weekly: 'Weekly', Monthly: 'Monthly', Quarterly: 'Quarterly', 'Half-yearly': 'Half-yearly', Yearly: 'Yearly',
    links_n: '{n} links', showing: 'Showing {a} of {b} links', not_cnt: '{n} probably stopped, not counted', not_counted: 'Not counted' },
  ar: { title: 'الاشتراكات', pay: 'ما تدفعه', cur: 'العملة', mcost: 'التكلفة الشهرية', ycost: 'التكلفة السنوية', usd_egp: 'الدولار بالجنيه', about: 'حوالي {a}',
    bill_a: 'تُدفع سنويًا: ', bill_b: '. التكلفة الشهرية تحسب 1/12 من سعرها السنوي، والتكلفة السنوية تحسبها مرة واحدة.',
    left_out: 'العملات لا تُجمع معًا. الاشتراكات المتوقفة غالبًا غير محسوبة.', no_cost: 'لا توجد اشتراكات نشطة.',
    d7: 'تتجدد خلال 7 أيام', none_7: 'لا شيء يتجدد خلال 7 أيام.', a_month: 'شهريًا', a_year: 'سنويًا',
    look_n: '{n} اشتراكات تحتاج نظرة', look_1: 'اشتراك واحد يحتاج نظرة', show: 'اعرضها', f_all: 'الكل', f_look: 'تحتاج نظرة', f_label: 'عرض الاشتراكات',
    stopped: 'يبدو أنه متوقف', failing: 'فشل (مرفوض)', none_look: 'لا شيء يحتاج نظرة.', empty: 'لا توجد اشتراكات',
    empty_b: 'تُكتشف الرسوم المتكررة تلقائيًا بعد المزامنة.', month: '/ شهريًا', year: '/ سنويًا',
    in_days: 'بعد {n} يومًا', tomorrow: 'غدًا', today: 'اليوم', none_all: 'لا توجد اشتراكات.', edit_x: 'تعديل {n}', ren_x: 'إعادة تسمية {n}',
    edit_t: 'إعادة تسمية التاجر', chg_x: 'عرض خصومات {n}', now_look: 'عرض {n} تحتاج نظرة', now_all: 'عرض كل الاشتراكات', left_cyc: 'غير محسوبة لعدم تحديد دورة الفوترة: ', saved: 'تم الحفظ', add: 'إضافة اشتراك', link_x: 'ربط {n} بتطبيق', renews: 'يتجدد {d}', wait: 'بانتظار أول خصم',
    lastc: 'آخر خصم مرتبط {a}', lastd: 'آخر خصم {a} · {d}', lastp: 'آخر دفعة {d}', c_none: 'لم تُرصد أي عملية خصم بعد', c_diff: 'السعر يختلف عن الخطة', c_unl: 'غير مرتبط باشتراك',
    Weekly: 'أسبوعي', Monthly: 'شهري', Quarterly: 'ربع سنوي', 'Half-yearly': 'نصف سنوي', Yearly: 'سنوي',
    links_n: '{n} روابط', showing: 'عرض {a} من {b} روابط', not_cnt: '{n} يبدو أنه متوقف وغير محسوب', not_counted: 'غير محسوب' },
};
const tr = (k, v) => t(T, k, v);
const amt = (n, cur) => bidi(money(n, /^[A-Z]{3}$/.test(cur) ? cur : 'EGP', lang()));
const when = (d, today) => { const n = daysUntil(d, today); return n <= 0 ? tr('today') : n === 1 ? tr('tomorrow') : tr('in_days', { n }); };
const renewText = (d, today) => (daysUntil(d, today) < 0 ? date(d, lang()) : `${when(d, today)} · ${date(d, lang())}`);

let meta = new Map(); // merchant id -> { app_domain, logo_data, category_id }, set per render
let linkCounts = new Map(); // merchant id -> how many links it has, set per render
let usdRate = null; // EGP per 1 USD for the "about" figures, set per render

// The one row component: every section calls it. r: a subscriptions row from matchLinks (or an orphan link row).
// grouped: no avatar (the group header carries it). Tap opens the link dialog; the pencil (only with a bank merchant) opens the merchant dialog.
function line(r, chipEl, { grouped = false } = {}) {
  const mid = r.merchant_id ?? r.id, L = r.link, m = meta.get(mid) || {}, name = L?.name || merchantName(mid);
  const { amount: price, cycle, next } = plan(r);
  // A stopped plan has no real renewal, so it shows the last payment instead (no date: keep the renew text).
  const renews = r.status === STOPPED && r.last_charge
    ? tr('lastp', { d: date(r.last_charge, lang(), { day: 'numeric', month: 'short', year: 'numeric' }) })
    : next && tr('renews', { d: renewText(next, cairoToday()) });
  const about = r.currency === 'USD' && aboutEgp(price, usdRate) != null && tr('about', { a: money(aboutEgp(price, usdRate), 'EGP', lang()) });
  const linkOnly = !r.orphan && String(r.id).startsWith('link-') && !r.differs; // linked charges but no detected row (D12)
  const l2 = r.orphan ? [tr('wait'), renews] : linkOnly ? [tr('lastd', { a: money(r.amount, r.currency, lang()), d: date(r.last_charge, lang(), { day: 'numeric', month: 'short' }) }), renews] : r.differs ? [tr('lastc', { a: money(r.amount, r.currency, lang()) }), renews] : [renews];
  const own = r.orphan ? chipOf('info', 'info', tr('c_none')) : r.differs ? chipOf('warn', 'warn', tr('c_diff')) : null;
  const given = [chipEl].flat(2).filter(Boolean);
  const hard = r.status === STOPPED || r.status === FAILING; // Failing > Probably stopped > Price differs > No charge > Not linked
  const shown = (hard && given.length ? given : own) || (given.length ? given : !L && chipOf('info', 'info', tr('c_unl')));
  const row = listRow({
    lead: grouped ? null : avatar({ linkLogo: L?.logo_data, merchantLogo: r.shared ? null : m.logo_data, name }),
    title: h('bdi', { text: name }),
    meta: [h('span', { class: 'ln', text: [L?.plan, cycle && tr(cycle), about].filter(Boolean).join(' · ') }),
      L && h('span', { class: 'ln' }, categoryChip(category(subCategory(L, m)), lang())), // read-only; the subscription's category by D1
      h('span', { class: 'ln', text: l2.filter(Boolean).join(' · ') })],
    end: moneyNode(price, r.currency),
    chip: shown || null,
    label: tr(L ? 'edit_x' : 'link_x', { n: name }),
    onClick: () => openLink({ row: r, merchantLogo: m.logo_data, linkCount: linkCounts.get(r.merchant_id ?? r.id) ?? 0 }),
  });
  const edit = !r.orphan && mid && h('button', { class: 'icon-btn sub2-edit', type: 'button', 'aria-label': tr('ren_x', { n: merchantName(mid) }),
    on: { click: () => openMerchant(mid, { domain: true, appDomain: m.app_domain, title: tr('edit_t'), toast: tr('saved') }) } }, ico('edit'));
  const chg = !r.orphan && mid && chargesButton({ label: tr('chg_x', { n: name }), onClick: () => openCharges({ linkId: L?.id, merchantId: mid, currency: r.currency, amount: r.amount, shared: r.shared, name }) });
  return h('div', { class: 'sub2' }, row, chg, edit);
}
const incChip = r => h('span', { class: 'chip warn' }, ico('up'),
  h('span', {}, amt(r.previous_price, r.currency), ' → ', amt(r.amount, r.currency),
    Number(r.previous_price) > 0 ? ` · ${Math.round((r.amount - r.previous_price) / r.previous_price * 100)}%` : ''));
const status = r => r.status === FAILING ? chipOf('err', 'x', tr('failing')) : r.status === STOPPED ? chipOf('warn', 'warn', tr('stopped')) : priceUp(r) && incChip(r);

// "What you pay": per currency, monthly and yearly. The "about EGP" row is only for USD at the saved rate.
function payCard(rows) {
  const c = costs(rows), cur = Object.keys(c).sort((a, b) => (a === 'EGP' ? -1 : b === 'EGP' ? 1 : a.localeCompare(b)));
  const usd = c.USD && aboutEgp(1, usdRate) != null;
  const yearly = yearlyBilled(rows).map(r => { const p = plan(r); return [h('bdi', { text: r.link?.name || merchantName(r.merchant_id ?? r.id) }), ' (', amt(p.amount, p.currency), ')']; });
  const sep = lang() === 'ar' ? '، ' : ', ';
  const left = noCycle(rows).map(r => h('bdi', { text: r.link?.name || merchantName(r.merchant_id ?? r.id) }));
  return card({ title: tr('pay') },
    cur.length ? dataTable({ heads: [tr('cur'), tr('mcost'), tr('ycost')], numericCols: [1, 2], rows: [
      ...cur.map(k => [k, moneyNode(c[k].month, k), moneyNode(c[k].year, k)]),
      ...(usd ? [[h('span', { class: 'muted', text: tr('usd_egp') }), ...['month', 'year'].map(f => h('span', { class: 'muted', text: tr('about', { a: money(aboutEgp(c.USD[f], usdRate), 'EGP', lang()) }) }))]] : [])] })
      : h('p', { class: 'muted', text: tr('no_cost') }),
    yearly.length > 0 && h('p', { class: 'small muted' }, tr('bill_a'), ...yearly.flatMap((n, i) => (i ? [sep, ...n] : n)), tr('bill_b')),
    h('p', { class: 'small muted' }, tr('left_out'), left.length > 0 && [' ', tr('left_cyc'), ...left.flatMap((n, i) => (i ? [sep, n] : [n]))]));
}

function soonCard(rows, today) {
  const list = renewing(rows, today).map(r => {
    const p = plan(r), name = r.link?.name || merchantName(r.merchant_id ?? r.id), m = meta.get(r.merchant_id ?? r.id) || {};
    return listRow({ lead: avatar({ linkLogo: r.link?.logo_data, merchantLogo: r.shared ? null : m.logo_data, name }), title: h('bdi', { text: name }),
      meta: h('span', { class: 'ln', text: renewText(p.next, today) }),
      end: [moneyNode(p.amount, p.currency), h('span', { class: 'small muted', text: ` ${tr(p.cycle === 'Yearly' ? 'a_year' : 'a_month')}` })],
      label: tr('edit_x', { n: name }), onClick: () => openLink({ row: r, merchantLogo: m.logo_data, linkCount: linkCounts.get(r.merchant_id ?? r.id) ?? 0 }) });
  });
  return card({ title: tr('d7') }, list.length ? list : h('p', { class: 'muted', text: tr('none_7') }));
}

// One app group: header with the whole group's monthly cost (never reduced by the filter) and the rows that pass the filter.
function groupNode(g, shownRows) {
  const c = costs(g.rows), cur = Object.keys(c).sort((a, b) => (a === 'EGP' ? -1 : b === 'EGP' ? 1 : a.localeCompare(b)));
  const stopped = g.rows.filter(r => r.status === STOPPED).length;
  const meta = [shownRows.length < g.rows.length ? tr('showing', { a: shownRows.length, b: g.rows.length }) : tr('links_n', { n: g.rows.length }), stopped && tr('not_cnt', { n: stopped })].filter(Boolean).join(' · ');
  return groupBlock({ lead: avatar({ linkLogo: g.logo, name: g.name }), title: h('bdi', { text: g.name }), meta,
    totals: cur.length ? cur.map(k => moneyNode(c[k].month, k)) : [h('span', { text: tr('not_counted') })],
    totalLabel: cur.map(k => `${money(c[k].month, k, lang())} ${tr('a_month')}`).join(lang() === 'ar' ? '، ' : ', ') || tr('not_counted'), per: cur.length ? tr('month') : null },
  ...shownRows.map(r => line(r, status(r), { grouped: true })));
}

function view(rows, orphans) {
  const today = cairoToday(), every = [...rows, ...orphans];
  const watch = isOn('sub_watch'), watchHost = h('div', { class: 'stack' }); // flag off: no host content, no extra query
  if (watch) mountWatch(watchHost, { rows, today, line, nameOf: merchantName, amt, per: r => r.cycle === 'Yearly' ? tr('year') : tr('month') });
  const nm = r => r.link?.name || merchantName(r.merchant_id ?? r.id);
  const looks = every.filter(needsLook);
  let filter = 'all';
  const noticeHost = h('div'), listHost = h('div', { tabindex: '-1' }); // focusable so "Show them" can move focus here
  function draw() {
    const shown = filter === 'all' ? every : looks;
    const items = groupByApp(every, nm).map(g => ({ g, rows: g.rows.filter(r => shown.includes(r)) })).filter(x => x.rows.length);
    noticeHost.replaceChildren(looks.length && filter === 'all' ? notice({ kind: 'warn', title: tr(looks.length === 1 ? 'look_1' : 'look_n', { n: looks.length }),
      actions: [h('button', { class: 'btn btn-secondary', type: 'button', text: tr('show'), on: { click: () => { filter = 'look'; seg.replaceWith(seg = mkSeg()); draw(); listHost.focus(); say(); } } })] }) : '');
    listHost.replaceChildren(card({}, items.length ? items.flatMap(({ g, rows }) => (g.domain ? groupNode(g, rows) : rows.map(r => line(r, status(r))))) : h('p', { class: 'muted', text: tr(filter === 'all' ? 'none_all' : 'none_look') })));
  }
  const say = () => toast(tr(filter === 'look' ? 'now_look' : 'now_all', { n: looks.length }));
  const mkSeg = () => segmented([{ value: 'all', label: tr('f_all'), count: every.length }, { value: 'look', label: tr('f_look'), count: looks.length }], filter,
    v => { filter = v; draw(); say(); }, { label: tr('f_label') });
  let seg = mkSeg();
  draw();
  return h('div', { class: 'stack' }, h('div', { class: 'subsum' }, payCard(rows.concat(orphans)), soonCard(every, today)),
    watch && watchHost, noticeHost, seg, listHost);
}


export async function render(container) {
  const add = h('button', { class: 'btn btn-secondary', type: 'button', text: tr('add'), on: { click: () => openLink() } });
  const head = pageHeader({ title: tr('title'), actions: add });
  const body = h('div', { class: 'stack' }), sk = [h('div'), h('div')];
  container.replaceChildren(head, body);
  stateLoading(sk[0], { shape: 'cards' }); stateLoading(sk[1], { rows: 4 }); body.replaceChildren(...sk);
  let data, links, linked, latest;
  try {
    const [, lt, r, lk, ln] = await Promise.all([load(), latestBankSms(), db.from('subscriptions').select('*'),
      db.from('subscription_links').select('*'), linkedCharges()]); latest = lt; // '*': logo_data is there once migration 022 is applied, absent before
    if (r.error) throw new Error(r.error.message);
    data = r.data;
    if (lk.error) throw new Error(lk.error.message);
    links = lk.data;
    linkCounts = links.reduce((c, x) => c.set(x.merchant_id, (c.get(x.merchant_id) ?? 0) + 1), new Map());
    if (ln.error) throw new Error(ln.error.message);
    linked = ln.data;
    const ids = [...new Set([...data.map(x => x.merchant_id ?? x.id), ...links.map(x => x.merchant_id).filter(Boolean)])];
    const m = ids.length ? await db.from('merchants').select('id, app_domain, logo_data, category_id').in('id', ids) : { data: [] };
    if (m.error) throw new Error(m.error.message);
    meta = new Map(m.data.map(x => [x.id, x]));
    const mr = Number(monthRate(cairoToday().slice(0, 7))?.egp_per_usd); usdRate = mr > 0 ? mr : null;
  } catch { return stateError(body, { onRetry: () => render(container) }); }
  container.replaceChildren(pageHeader({ title: tr('title'), updated: latest, actions: add }), body);
  const { rows, orphans } = matchLinks(data, links, linked);
  if (!rows.length && !orphans.length) return stateEmpty(body, { title: tr('empty'), body: tr('empty_b'), icon: 'sub' });
  body.replaceChildren(view(rows, orphans));
}

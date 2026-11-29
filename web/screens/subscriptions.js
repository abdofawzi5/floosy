// Subscriptions: one select, split in the browser. Rows expand to the merchant's transactions; the pencil edits name and app domain.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, date, cairoToday } from '../format.js';
import { bidi, stateLoading, stateEmpty, stateError, openDialog, toast, dataChanged, logoIcon, disclosure, chip } from '../ui.js';
import { load, category, merchantName, isOn } from '../data.js';
import { open as openTx } from '../dialogs/transaction-detail.js';
import { groupStats } from './sub-group-calc.js';
import { mountWatch } from './sub-watch.js';

const T = {
  en: { title: 'Subscriptions', cost: 'Monthly cost', cost_h: 'Yearly plans counted as one twelfth. Currencies are not added together.', no_cost: 'No active subscriptions.',
    attn: 'Needs attention', inc: 'Price increases', d7: 'Renewing in the next 7 days', d30: 'Renewing in the next 30 days',
    stopped: 'Probably stopped', failing: 'Failing (declined)', none_attn: 'Nothing needs attention.', none_inc: 'No price changes.',
    none_7: 'Nothing renews this week.', none_30: 'Nothing else renews this month.', empty: 'No subscriptions found',
    empty_b: 'Repeating charges are found automatically after a sync.', month: '/ month', year: '/ year',
    in_days: 'in {n} days', tomorrow: 'tomorrow', today: 'today', all: 'All subscriptions', none_all: 'No subscriptions.',
    edit_x: 'Edit {n}', total: 'Total paid', changes: 'Price changes', txs: 'Transactions', g_empty: 'No transactions yet.', g_empty_b: 'Charges appear here after the next sync.',
    g_fail: 'Could not load the transactions.', edit_t: 'Edit subscription', f_name: 'Name', f_name_h: 'Leave empty to show the original name.',
    f_dom: 'App domain', f_dom_h: 'For example example.com. Leave empty for no logo.', logo_h: 'The logo appears after the next Mac sync. Until then the category icon shows.',
    save: 'Save', cancel: 'Cancel', close: 'Close', saved: 'Saved', e_name: 'Name can be at most 80 characters.',
    e_dom: 'Enter a domain such as example.com, without https:// or a path.', e_dom_len: 'Domain can be at most 253 characters.', fail: 'Couldn’t save. Nothing was changed. Try again.' },
  ar: { title: 'الاشتراكات', cost: 'التكلفة الشهرية', cost_h: 'الخطط السنوية تُحتسب بجزء من اثني عشر. لا تُجمع العملات معًا.', no_cost: 'لا توجد اشتراكات نشطة.',
    attn: 'تحتاج إلى انتباه', inc: 'زيادات الأسعار', d7: 'تتجدد خلال 7 أيام', d30: 'تتجدد خلال 30 يومًا',
    stopped: 'يبدو أنه متوقف', failing: 'فشل (مرفوض)', none_attn: 'لا شيء يحتاج إلى انتباه.', none_inc: 'لا تغييرات في الأسعار.',
    none_7: 'لا شيء يتجدد هذا الأسبوع.', none_30: 'لا شيء آخر يتجدد هذا الشهر.', empty: 'لا توجد اشتراكات',
    empty_b: 'تُكتشف الرسوم المتكررة تلقائيًا بعد المزامنة.', month: '/ شهريًا', year: '/ سنويًا',
    in_days: 'بعد {n} يومًا', tomorrow: 'غدًا', today: 'اليوم', all: 'كل الاشتراكات', none_all: 'لا توجد اشتراكات.',
    edit_x: 'تعديل {n}', total: 'إجمالي المدفوع', changes: 'تغييرات السعر', txs: 'المعاملات', g_empty: 'لا توجد معاملات بعد.', g_empty_b: 'تظهر الرسوم هنا بعد المزامنة التالية.',
    g_fail: 'تعذّر تحميل المعاملات.', edit_t: 'تعديل الاشتراك', f_name: 'الاسم', f_name_h: 'اتركه فارغًا لعرض الاسم الأصلي.',
    f_dom: 'نطاق التطبيق', f_dom_h: 'مثل example.com. اتركه فارغًا لعدم عرض شعار.', logo_h: 'يظهر الشعار بعد المزامنة التالية على الماك. حتى ذلك الحين تظهر أيقونة الفئة.',
    save: 'حفظ', cancel: 'إلغاء', close: 'إغلاق', saved: 'تم الحفظ', e_name: 'الاسم لا يزيد على 80 حرفًا.',
    e_dom: 'أدخل نطاقًا مثل example.com، بدون https:// أو مسار.', e_dom_len: 'النطاق لا يزيد على 253 حرفًا.', fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.' },
};
const tr = (k, v) => t(T, k, v);
const STOPPED = 'Probably stopped', FAILING = 'Failing (declined)';

const dayDiff = (a, b) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 864e5);

// Pure: rows (subscriptions table) and today ('YYYY-MM-DD' Cairo) -> the screen's sections.
export function split(rows, today) {
  const live = rows.filter(r => r.status !== STOPPED);
  const cost = {};
  for (const r of live) cost[r.currency] = (cost[r.currency] || 0) + Number(r.monthly_cost || 0);
  const renew = (a, b) => live.filter(r => r.status !== FAILING && r.next_renewal && dayDiff(r.next_renewal, today) >= a && dayDiff(r.next_renewal, today) <= b)
    .sort((x, y) => x.next_renewal.localeCompare(y.next_renewal));
  return {
    cost,
    attention: rows.filter(r => r.status === STOPPED || r.status === FAILING),
    increases: rows.filter(r => r.previous_price != null && Number(r.amount) > Number(r.previous_price)),
    in7: renew(0, 7), in30: renew(8, 30),
  };
}

const amt = (n, cur) => bidi(money(n, cur === 'USD' ? 'USD' : 'EGP', lang()));
const when = (d, today) => { const n = dayDiff(d, today); return n <= 0 ? tr('today') : n === 1 ? tr('tomorrow') : tr('in_days', { n }); };

let meta = new Map(); // merchant id -> { app_domain, logo_data, category_id }, set per render
const openIds = new Set(); // expanded merchants survive the re-render after an edit
const DOMAIN = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/; // same as migration 010
const dlg = () => document.getElementById('dlg');

async function loadPanel(panel, mid) {
  stateLoading(panel, { rows: 3 });
  const { data, error } = await db.from('v_transactions').select('*').eq('merchant_id', mid).order('occurred_at', { ascending: false });
  if (error) return stateError(panel, { title: tr('g_fail'), body: ' ', onRetry: () => loadPanel(panel, mid) });
  if (!data.length) return stateEmpty(panel, { title: tr('g_empty'), body: tr('g_empty_b') });
  const { total, history } = groupStats(data);
  const sum = Object.entries(total).sort(([a], [b]) => a.localeCompare(b));
  panel.replaceChildren(
    h('div', {}, h('h3', { text: tr('total') }), h('div', { class: 'totals' }, ...sum.map(([c, v]) => h('span', { class: 'big' }, amt(v, c))))),
    history.length > 0 && h('div', {}, h('h3', { text: tr('changes') }), h('ul', { class: 'hist' },
      ...history.map(x => h('li', {}, amt(x.from, x.currency), ' → ', amt(x.to, x.currency), h('span', { class: 'muted', text: date(x.at.slice(0, 10), lang()) }))))),
    h('div', {}, h('h3', { text: tr('txs') }), h('ul', { class: 'gtxs' }, ...data.map(x => h('li', {},
      h('button', { class: 'gtx', type: 'button', on: { click: () => openTx(x.id) } },
        h('span', { class: 'd', text: date(x.occurred_at.slice(0, 10), lang()) }), x.kind === 'declined' && chip.declined(),
        h('span', { class: 'a' }, amt(x.amount, x.currency)), ico('chev', 'flip')))))));
}

function editDialog(mid) {
  const m = meta.get(mid) || {}, orig = merchantName(mid) !== mid ? merchantName(mid) : '';
  const field = (id, label, help, attrs, val) => {
    const input = h('input', { class: 'input', id, type: 'text', value: val || '', 'aria-describedby': `${id}-h ${id}-e`, ...attrs });
    const err = h('p', { class: 'err', id: `${id}-e`, role: 'alert', hidden: true });
    return { input, err, node: h('div', { class: 'field' }, h('label', { for: id, text: label }), input, h('p', { class: 'help', id: `${id}-h`, text: help }), err) };
  };
  const fn = field('sb-name', tr('f_name'), tr('f_name_h'), { maxlength: 400 }, orig);
  const fd = field('sb-dom', tr('f_dom'), tr('f_dom_h'), { maxlength: 400, dir: 'ltr', inputmode: 'url', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' }, m.app_domain);
  const status = h('div');
  const bad = (f, msg) => { f.err.replaceChildren(ico('warn'), msg); f.err.hidden = false; f.input.setAttribute('aria-invalid', 'true'); };
  const save = h('button', { class: 'btn btn-primary', type: 'submit', text: tr('save') });
  const form = h('form', { class: 'stack', novalidate: true, on: { submit: async e => {
    e.preventDefault();
    for (const f of [fn, fd]) { f.err.hidden = true; f.input.removeAttribute('aria-invalid'); }
    status.replaceChildren();
    const display_name = fn.input.value.trim() || null, app_domain = fd.input.value.trim().toLowerCase() || null;
    if (display_name && ([...display_name].length > 80 || /[\u0000-\u001F\u007F-\u009F]/.test(display_name))) return (bad(fn, tr('e_name')), fn.input.focus());
    if (app_domain && app_domain.length > 253) return (bad(fd, tr('e_dom_len')), fd.input.focus());
    if (app_domain && !DOMAIN.test(app_domain)) return (bad(fd, tr('e_dom')), fd.input.focus());
    save.disabled = true;
    const { error } = await db.from('merchants').update({ display_name, app_domain }).eq('id', mid);
    save.disabled = false;
    if (error) return status.replaceChildren(h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('p', { class: 'grow', text: error.message || tr('fail') })));
    dlg().close(); toast(tr('saved')); dataChanged();
  } } },
  h('p', { class: 'raw', dir: 'ltr', text: mid }), fn.node, fd.node,
  h('p', { class: 'hint' }, ico('info'), h('span', { text: tr('logo_h') })), status,
  h('div', { class: 'dlg-f' }, h('button', { class: 'btn btn-secondary', type: 'button', text: tr('cancel'), on: { click: () => dlg().close() } }), save));
  dlg().replaceChildren(
    h('div', { class: 'dlg-h' }, h('h2', { id: 'dlg-title', text: tr('edit_t') }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('close'), on: { click: () => dlg().close() } }, ico('x'))),
    h('div', { class: 'dlg-b' }, form));
  openDialog(dlg());
}

// The one row component: every section calls it, so each subscription can be expanded and edited.
function line(r, chipEl) {
  const mid = r.merchant_id ?? r.id, name = merchantName(mid), m = meta.get(mid) || {};
  const per = r.cycle === 'Yearly' ? tr('year') : tr('month');
  const panel = h('div', { class: 'panel' });
  const main = h('button', { class: 'sub2-main', type: 'button' },
    logoIcon(m.logo_data, category(m.category_id)),
    h('span', { class: 'l' }, h('strong', { class: 'nm', text: name }), name !== mid && h('span', { class: 'raw', dir: 'ltr', text: mid }),
      h('span', { class: 'small muted' }, amt(r.amount, r.currency), ` ${per}`, r.next_renewal && ` · ${date(r.next_renewal, lang())}`),
      h('span', { class: 'chipline' }, chipEl)),
    ico('chev', 'chev'));
  let loaded = false;
  disclosure(main, panel, { open: openIds.has(mid), onToggle: o => {
    o ? openIds.add(mid) : openIds.delete(mid);
    if (o && !loaded) { loaded = true; loadPanel(panel, mid); }
  } });
  const edit = h('button', { class: 'icon-btn sub2-edit', type: 'button', 'aria-label': tr('edit_x', { n: name }), on: { click: () => editDialog(mid) } }, ico('edit'));
  return h('div', { class: 'sub2w' }, h('div', { class: 'sub2' }, main, edit), panel);
}
const section = (title, rows, none) => h('section', { class: 'card' }, h('h2', { text: title }), rows.length ? rows : h('p', { class: 'muted', text: none }));

function view(rows) {
  const today = cairoToday(), s = split(rows, today);
  const costs = Object.entries(s.cost).sort(([a], [b]) => a.localeCompare(b)).map(([cur, v]) =>
    h('p', { class: 'kpi' }, h('span', { class: 'big' }, amt(v, cur))));
  const status = r => r.status === STOPPED ? h('span', { class: 'chip warn' }, ico('warn'), tr('stopped'))
    : r.status === FAILING ? h('span', { class: 'chip err' }, ico('x'), tr('failing'))
    : r.next_renewal && h('span', { class: 'chip tint', text: when(r.next_renewal, today) });
  const attn = s.attention.map(r => line(r, status(r)));
  const incChip = r => h('span', { class: 'chip warn' }, ico('up'),
    h('span', {}, amt(r.previous_price, r.currency), ' → ', amt(r.amount, r.currency),
      ` · ${Math.round((r.amount - r.previous_price) / r.previous_price * 100)}%`));
  const inc = s.increases.map(r => line(r, incChip(r)));
  const watch = isOn('sub_watch'), watchHost = h('div', { class: 'stack' }); // flag off: no host content, no extra query
  if (watch) mountWatch(watchHost, { rows, today, line, nameOf: merchantName, amt, per: r => r.cycle === 'Yearly' ? tr('year') : tr('month') });
  const ren = list => list.map(r => line(r, h('span', { class: 'chip tint', text: when(r.next_renewal, today) })));
  const all = rows.slice().sort((a, b) => merchantName(a.merchant_id ?? a.id).localeCompare(merchantName(b.merchant_id ?? b.id))).map(r => line(r, [status(r), watch && s.increases.includes(r) && incChip(r)]));
  return h('div', { class: 'stack' },
    h('section', { class: 'card' }, h('h2', { text: tr('cost') }),
      costs.length ? h('div', { class: 'kpis' }, ...costs) : h('p', { class: 'muted', text: tr('no_cost') }),
      h('p', { class: 'small muted', text: tr('cost_h') })),
    watch && watchHost, section(tr('attn'), attn, tr('none_attn')), !watch && section(tr('inc'), inc, tr('none_inc')),
    section(tr('d7'), ren(s.in7), tr('none_7')), section(tr('d30'), ren(s.in30), tr('none_30')),
    section(tr('all'), all, tr('none_all')));
}

export async function render(container) {
  const head = h('div', { class: 'page-h' }, h('h1', { text: tr('title') }));
  const body = h('div');
  container.replaceChildren(head, body);
  stateLoading(body, { rows: 4 });
  let data;
  try {
    await load();
    const r = await db.from('subscriptions').select('*');
    if (r.error) throw new Error(r.error.message);
    data = r.data;
    const ids = [...new Set(data.map(x => x.merchant_id ?? x.id))];
    const m = ids.length ? await db.from('merchants').select('id, app_domain, logo_data, category_id').in('id', ids) : { data: [] };
    if (m.error) throw new Error(m.error.message);
    meta = new Map(m.data.map(x => [x.id, x]));
  } catch { return stateError(body, { onRetry: () => render(container) }); }
  if (!data.length) return stateEmpty(body, { title: tr('empty'), body: tr('empty_b'), icon: 'sub' });
  body.replaceChildren(view(data));
}

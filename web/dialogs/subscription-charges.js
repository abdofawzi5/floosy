// The subscription charges dialog (read-only), in the shared #dlg: one v_transactions query, rows from the shared tx-row.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money } from '../format.js';
import { dialogShell, dialogFooter, openDialog, notice, bidi, stateLoading, stateEmpty, stateError } from '../ui.js';
import { txRow } from '../tx-row.js';

const T = {
  en: { title: 'Charges of {n}', shared: 'This bill is shared with other apps, so only charges of {a} are listed. After a price change, older charges at the old price are not shown. Link each charge to its subscription to see them here.',
    chHint: 'These are the charges linked to this subscription, at any price. To link or unlink one, open it.',
    total: 'Total paid', total_n: 'Total of the latest {n}', n: '{n} charges', one: '1 charge', declined: 'Declined attempts are not counted.', limit: 'Showing the latest {m} of {n}.',
    empty: 'No charges yet', empty_b: 'Bank charges for this merchant appear here after a sync.', err: 'Could not load the charges', err_b: 'Check your connection and try again.', close: 'Close' },
  ar: { title: 'خصومات {n}', shared: 'هذه الفاتورة مشتركة مع تطبيقات أخرى، لذلك تظهر الخصومات بمبلغ {a} فقط. بعد تغيّر السعر لا تظهر الخصومات القديمة بالسعر السابق. اربط كل خصم باشتراكه لتراه هنا.',
    chHint: 'هذه هي الخصومات المرتبطة بهذا الاشتراك مهما كان السعر. لربط خصم أو فكّه افتحه.',
    total: 'إجمالي المدفوع', total_n: 'إجمالي آخر {n}', n: '{n} خصومات', one: 'خصم واحد', declined: 'المحاولات المرفوضة غير محسوبة.', limit: 'عرض آخر {m} من {n}.',
    empty: 'لا توجد خصومات بعد', empty_b: 'تظهر هنا خصومات البنك لهذا التاجر بعد المزامنة.', err: 'تعذّر تحميل الخصومات', err_b: 'تحقق من الاتصال وحاول مرة أخرى.', close: 'إغلاق' },
};
const tr = (k, v) => t(T, k, v);
const LIMIT = 24;
// Paid rows summed per currency: [[cur, sum], ...], EGP first then A-Z. No conversion (a rate may be missing).
export const totalsByCurrency = paid => {
  const m = new Map();
  for (const x of paid) if (x.kind !== 'declined') m.set(x.currency, (m.get(x.currency) || 0) + Number(x.amount));
  return [...m].sort(([a], [b]) => (a === 'EGP' ? -1 : b === 'EGP' ? 1 : a.localeCompare(b)));
};
// When older charges are cut off, the sum covers only the listed ones, so the label says so.
export const totalLabel = (count, shown) => count > LIMIT ? tr('total_n', { n: shown }) : tr('total');
const dlg = () => document.getElementById('dlg');

// { linkId, merchantId, currency (optional: all currencies when omitted), amount, shared, name }. amount only filters when shared (one merchant, many apps).
// linkId (a subscription link): lists its linked charges at any price; merchant, currency and amount are not used.
export function open({ linkId, merchantId, currency, amount, shared = false, name }) {
  const body = h('div', { class: 'stack' });
  dialogShell(dlg(), tr('title', { n: name }), body, dialogFooter(dlg(), { cancel: false,
    primary: h('button', { class: 'btn btn-primary', type: 'button', text: tr('close'), on: { click: () => dlg().close() } }) }));
  openDialog(dlg());
  const run = async () => {
    stateLoading(body, { rows: 4 });
    let q = db.from('v_transactions').select('*', { count: 'exact' }).in('kind', ['charge', 'declined']);
    if (linkId) q = q.eq('subscription_link_id', linkId);
    else {
      q = q.eq('merchant_id', merchantId);
      if (currency) q = q.eq('currency', currency);
      if (shared) q = q.eq('amount', amount);
    }
    const { data, error, count } = await q.order('occurred_at', { ascending: false }).order('id', { ascending: false }).limit(LIMIT);
    if (error) return stateError(body, { title: tr('err'), body: tr('err_b'), onRetry: run });
    if (!data.length) return stateEmpty(body, { title: tr('empty'), body: tr('empty_b'), icon: 'list', compact: true });
    const paid = data.filter(x => x.kind !== 'declined');
    const totals = totalsByCurrency(paid);
    const note = linkId ? h('p', { class: 'hint' }, ico('info'), h('span', { text: tr('chHint') }))
      : shared && notice({ kind: 'info', body: tr('shared', { a: bidi(money(amount, currency, lang())) }) });
    body.replaceChildren(...[
      note,
      h('div', { class: 'ch-total' }, h('span', {}, h('b', { text: `${totalLabel(count, paid.length)} ` }), ...totals.flatMap(([cur, sum], i) => [i ? ' · ' : '', bidi(money(sum, cur, lang()))])),
        h('span', { class: 'muted', text: paid.length === 1 ? tr('one') : tr('n', { n: paid.length }) })),
      h('div', { class: 'card lrows' }, ...data.map(x => txRow(x, { showDate: true }))),
      data.some(x => x.kind === 'declined') && h('p', { class: 'hint', text: tr('declined') }),
      count > LIMIT && h('p', { class: 'hint', text: tr('limit', { m: LIMIT, n: count }) })].filter(Boolean));
  };
  run();
}

// Settings > Rates tab: USD rates table and its edit dialog. Mounted by settings.js.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { monthLabel } from '../format.js';
import { load } from '../data.js';
import { bidi, toast, openDialog, dataChanged, stateError } from '../ui.js';

const T = {
  en: { rates_t: 'Rates used (EGP per 1 USD)',
    rates_h: 'If a month has no rate, the closest earlier rate is used and its figures are marked as estimates. If there is no earlier rate, that month can’t be shown in US dollars until you add one.',
    month: 'Month',
    rate: 'Rate',
    src: 'Source',
    api: 'Online rate',
    manual: 'By hand',
    est: 'Estimate: uses {m} ({r})',
    none: 'No rate, no earlier rate',
    add: 'Add rate',
    edit: 'Edit rate',
    dlg: 'Rate for {m}',
    label: 'EGP per 1 USD',
    help: 'For example 49.50.',
    bad: 'Enter a rate above zero, with up to 4 decimals.',
    ok: 'Saved. {m} now uses {r}.',
    fail: 'Couldn’t save. Try again.',
    cancel: 'Cancel',
    save: 'Save',
    close: 'Close',
    no_rates: 'No months yet.' },
  ar: { rates_t: 'الأسعار المستخدمة (جنيه لكل 1 دولار)',
    rates_h: 'إذا لم يكن للشهر سعر، يُستخدم أقرب سعر سابق وتُعلَّم أرقامه كتقديرية. وإذا لم يوجد سعر سابق، لا يمكن عرض الشهر بالدولار حتى تضيف سعرًا.',
    month: 'الشهر',
    rate: 'السعر',
    src: 'المصدر',
    api: 'سعر إلكتروني',
    manual: 'يدوي',
    est: 'تقدير: يستخدم {m} ({r})',
    none: 'لا سعر ولا سعر سابق',
    add: 'إضافة سعر',
    edit: 'تعديل السعر',
    dlg: 'سعر {m}',
    label: 'جنيه لكل 1 دولار',
    help: 'مثلًا 49.50.',
    bad: 'أدخل سعرًا أكبر من صفر، حتى 4 خانات عشرية.',
    ok: 'تم الحفظ. شهر {m} يستخدم الآن {r}.',
    fail: 'تعذّر الحفظ. حاول مرة أخرى.',
    cancel: 'إلغاء',
    save: 'حفظ',
    close: 'إغلاق',
    no_rates: 'لا توجد أشهر بعد.' },
};
const tr = (k, v) => t(T, k, v);
const RATE_RE = /^\d+(\.\d{1,4})?$/;
const fmt = n => String(Number(n)); // 49.5 stays 49.5; no trailing zeros to re-type

function rateDialog(month, current, onDone) {
  const dlg = document.getElementById('dlg');
  const input = h('input', { id: 'rate-in', class: 'input', inputmode: 'decimal', dir: 'ltr', placeholder: '49.50', autocomplete: 'off',
    'aria-describedby': 'rate-help rate-err', value: current != null ? fmt(current) : null });
  const err = h('span', { class: 'err', id: 'rate-err', role: 'alert', hidden: true }, ico('warn'), h('span', { text: tr('bad') }));
  const m = monthLabel(month, lang());
  const form = h('form', { class: 'stack', novalidate: true, on: { submit: async e => {
    e.preventDefault();
    const v = input.value.trim();
    err.hidden = RATE_RE.test(v) && Number(v) > 0;
    input.setAttribute('aria-invalid', String(!err.hidden));
    if (!err.hidden) return input.focus();
    save.disabled = true;
    try { await onDone(Number(v)); dlg.close(); toast(tr('ok', { m, r: v })); dataChanged(); }
    catch (x) { console.error(x); err.lastChild.textContent = tr('fail'); err.hidden = false; save.disabled = false; }
  } } },
  h('div', { class: 'field' }, h('label', { for: 'rate-in', text: tr('label') }), input, h('span', { class: 'help', id: 'rate-help', text: tr('help') }), err),
  h('div', { class: 'dlg-f' }, h('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => dlg.close() }, text: tr('cancel') }),
    h('button', { class: 'btn btn-primary', type: 'submit', text: tr('save') })));
  const save = form.querySelector('[type=submit]');
  dlg.replaceChildren(
    h('div', { class: 'dlg-h' }, h('h2', { id: 'dlg-title', text: tr('dlg', { m }) }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('close'), on: { click: () => dlg.close() } }, ico('x'))),
    h('div', { class: 'dlg-b' }, form));
  openDialog(dlg);
}

const must = ({ error }) => { if (error) throw new Error(error.message); };

function ratesTable(rows, sources) {
  const body = [...rows].sort((a, b) => b.month.localeCompare(a.month)).map(r => {
    const own = r.egp_per_usd != null && !r.estimated, ml = monthLabel(r.month, lang());
    const state = own ? bidi(fmt(r.egp_per_usd))
      : r.egp_per_usd != null ? h('span', { class: 'chip warn' }, ico('warn'), tr('est', { m: monthLabel(r.rate_month, lang()), r: fmt(r.egp_per_usd) }))
      : h('span', { class: 'chip err' }, ico('x'), tr('none'));
    const exists = sources.has(r.month);
    const act = tr(exists ? 'edit' : 'add');
    // Insert for a new month, update for an existing one. Source is always 'manual': a hand rate wins over 'api'.
    const onDone = v => (exists
      ? db.from('fx_rates').update({ egp_per_unit: v, source: 'manual' }).eq('currency', 'USD').eq('month', `${r.month}-01`)
      : db.from('fx_rates').insert({ currency: 'USD', month: `${r.month}-01`, egp_per_unit: v, source: 'manual' })).then(must);
    return h('tr', {}, h('th', { scope: 'row', text: ml }), h('td', {}, state), h('td', { text: exists ? tr(sources.get(r.month)) : '—' }),
      h('td', { class: 'end' }, h('button', { class: 'btn btn-ghost', type: 'button', 'aria-label': `${act} · ${ml}`,
        on: { click: () => rateDialog(r.month, exists ? own && r.egp_per_usd : null, onDone) }, text: act })));
  });
  return h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: tr('month') }), h('th', { scope: 'col', text: tr('rate') }), h('th', { scope: 'col', text: tr('src') }),
      h('th', { scope: 'col' }, h('span', { class: 'sr', text: tr('edit') })))),
    h('tbody', {}, body)));
}

export async function render(el) {
  const [{ rates }, fx] = await Promise.all([load(), db.from('fx_rates').select('month,source').eq('currency', 'USD')]);
  if (fx.error) return stateError(el, { onRetry: () => render(el) });
  const sources = new Map(fx.data.map(r => [r.month.slice(0, 7), r.source]));
  el.replaceChildren(h('section', { class: 'card', 'aria-labelledby': 'h-rates' }, h('h2', { id: 'h-rates', text: tr('rates_t') }), h('p', { class: 'small muted', text: tr('rates_h') }),
    rates.length ? ratesTable(rates, sources) : h('p', { class: 'muted', text: tr('no_rates') })));
}

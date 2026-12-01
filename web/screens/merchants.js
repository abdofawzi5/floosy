// Merchants: one v_merchants query (with logo_data, which the data.js cache never holds). Search and sort live in the hash.
// A row body opens that merchant's transactions; the category combobox and the pencil sit beside it, never inside the body button.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, date } from '../format.js';
import { toast, stateLoading, stateEmpty, stateError, avatar, listRow, moneyNode, pageHeader } from '../ui.js';
import { load, invalidate, category, name, userCategories, pickable, merchantName } from '../data.js';
import { combobox } from '../combobox.js';
import { open as openMerchant } from '../dialogs/merchant-edit.js';
import { open as openMerge } from '../dialogs/merchant-merge.js';
import { SORTS, DEFAULT_SORT, nameOf, listMerchants, droppedLinks } from './merchants-calc.js';

const T = {
  en: { title: 'Merchants', hint: 'Totals are in EGP. Charges in US dollars that have no rate yet are not counted.', search: 'Search by name or bank name',
    sort: 'Sort by', spend: 'Most spent', count: 'Most transactions', name: 'Name A to Z', seen: 'Last seen', no_cat: 'No category', cat_x: 'Category of {n}',
    cat_aria: 'Category of {n}: {c}. Change', ren_x: 'Rename {n}', mrg_x: 'Merge {n} with other merchants', show_x: 'Show transactions of {n}. {c}. {m}', bank: 'Bank name:', last: 'Last {d}', no_tx: 'No transactions yet',
    tx_one: '{n} transaction', tx_other: '{n} transactions', saved: 'Category of {n} saved: {c}.', fail: 'Couldn’t save. Nothing was changed. Try again.', renamed: 'Renamed. Every transaction of this merchant shows the new name.',
    empty: 'No merchants yet', empty_b: 'Merchants appear after the Mac syncs your first bank messages.', none: 'No merchant matches “{q}”', none_b: 'Check the spelling, or search by the bank name.',
    clear: 'Clear search', err: 'Couldn’t load merchants', err_b: 'Your data is safe. Check your connection and try again.' },
  ar: { title: 'التجار', hint: 'الإجماليات بالجنيه المصري. لا تُحسب المشتريات بالدولار التي لا يوجد لها سعر صرف بعد.', search: 'ابحث بالاسم أو باسم البنك',
    sort: 'الترتيب', spend: 'الأكثر إنفاقًا', count: 'الأكثر معاملات', name: 'الاسم من أ إلى ي', seen: 'آخر ظهور', no_cat: 'بدون تصنيف', cat_x: 'تصنيف {n}',
    cat_aria: 'تصنيف {n}: {c}. تغيير', ren_x: 'إعادة تسمية {n}', mrg_x: 'دمج {n} مع تجار آخرين', show_x: 'عرض معاملات {n}. {c}. {m}', bank: 'اسم البنك:', last: 'آخر معاملة {d}', no_tx: 'لا توجد معاملات بعد',
    tx_one: 'معاملة واحدة', tx_two: 'معاملتان', tx_few: '{n} معاملات', tx_many: '{n} معاملة', tx_other: '{n} معاملة', saved: 'تم حفظ تصنيف {n}: {c}.', fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.',
    renamed: 'تمت إعادة التسمية. كل معاملات هذا التاجر تعرض الاسم الجديد.',
    empty: 'لا يوجد تجار بعد', empty_b: 'يظهر التجار بعد أن يزامن الماك أول رسائلك البنكية.', none: 'لا يوجد تاجر يطابق “{q}”', none_b: 'تأكد من الإملاء، أو ابحث باسم البنك.',
    clear: 'مسح البحث', err: 'تعذّر تحميل التجار', err_b: 'بياناتك بأمان. تحقق من اتصالك وحاول مرة أخرى.' },
};
const tr = (k, v) => t(T, k, v);
const count = n => tr(`tx_${lang() === 'ar' ? new Intl.PluralRules('ar').select(n) : n === 1 ? 'one' : 'other'}`, { n });

const NONE = 'uncategorised'; // merchants.category_id is not null: "No category" writes this
function categoryPick(m, onSaved) {
  const nm = nameOf(m), label = tr('cat_x', { n: nm });
  const opts = [{ value: NONE, label: tr('no_cat'), labelAr: tr('no_cat') },
    ...pickable(userCategories(), m.category_id).map(c => ({ value: c.id, label: c.name, labelAr: c.name_ar || c.name, icon: c.icon, color: c.color, colorHex: c.color_hex }))];
  const shown = () => opts.find(o => o.value === m.category_id)?.[lang() === 'ar' ? 'labelAr' : 'label'] ?? tr('no_cat');
  const cb = combobox({ label, options: opts, value: opts.some(o => o.value === m.category_id) ? m.category_id : NONE, searchMin: 7, chip: true, onChange: async v => {
    const { error } = await db.from('merchants').update({ category_id: v }).eq('id', m.id);
    if (error) { cb.value = m.category_id; return toast(tr('fail')); }
    m.category_id = v; invalidate(); // no re-route: keeps scroll and focus; only the shared lookup cache is dropped
    cb.trigger.setAttribute('aria-label', tr('cat_aria', { n: nm, c: shown() }));
    toast(tr('saved', { n: nm, c: opts.find(o => o.value === v)?.[lang() === 'ar' ? 'labelAr' : 'label'] }));
  } });
  cb.trigger.setAttribute('aria-label', tr('cat_aria', { n: nm, c: shown() }));
  return cb;
}

function row(m, onMerge) {
  const nm = nameOf(m), none = !(m.tx_count > 0), total = money(Number(m.spent_egp), 'EGP', lang());
  const body = listRow({
    lead: avatar({ merchantLogo: m.logo_data, name: nm }),
    title: h('bdi', { text: nm }),
    meta: [m.display_name?.trim() && m.display_name.trim() !== m.id && h('span', { class: 'ln' }, tr('bank'), ' ', h('bdi', { class: 'mono', dir: 'ltr', text: m.id })),
      h('span', { class: 'ln', text: none ? tr('no_tx') : `${count(m.tx_count)} · ${tr('last', { d: date(m.last_seen, lang(), { day: 'numeric', month: 'short', year: 'numeric' }) })}` })].filter(Boolean),
    end: none ? h('span', { class: 'muted', text: '—' }) : moneyNode(Number(m.spent_egp), 'EGP'),
    label: tr('show_x', { n: nm, c: count(m.tx_count || 0), m: none ? tr('no_tx') : total }),
    onClick: () => { location.hash = `#transactions?merchant=${encodeURIComponent(m.id)}`; },
  });
  const edit = h('button', { class: 'icon-btn mrow-edit', type: 'button', 'aria-label': tr('ren_x', { n: nm }), title: tr('ren_x', { n: nm }),
    on: { click: () => openMerchant(m.id, { toast: tr('renamed') }) } }, ico('edit'));
  const mrg = h('button', { class: 'icon-btn mrow-edit', type: 'button', 'aria-label': tr('mrg_x', { n: nm }), title: tr('mrg_x', { n: nm }), on: { click: () => onMerge(m.id) } }, ico('merge'));
  return h('div', { class: none ? 'mrow dim' : 'mrow' }, body, h('div', { class: 'mrow-acts' }, categoryPick(m), edit, mrg));
}

export async function render(container, params = {}) {
  let q = (params.q || '').slice(0, 100), sort = SORTS.includes(params.sort) ? params.sort : DEFAULT_SORT;
  const head = pageHeader({ title: tr('title') }), body = h('div', { class: 'stack' });
  container.replaceChildren(head, body);
  stateLoading(body, { rows: 5 });
  let rows;
  try {
    // logo_data is at most ~28 KB per merchant and most are null: one query is fine for one owner.
    const [, r] = await Promise.all([load(), db.from('v_merchants').select('*')]);
    if (r.error) throw new Error(r.error.message);
    rows = r.data;
  } catch { return stateError(body, { title: tr('err'), body: tr('err_b'), onRetry: () => render(container, params) }); }
  if (!rows.length) return stateEmpty(body, { title: tr('empty'), body: tr('empty_b'), icon: 'store' });

  const list = h('div', { class: 'mlist' });
  // One RPC does the merge (migration 024). The dropped-links count is read first, with the same rule: same currency+amount, the kept merchant's link wins.
  const onMerge = start => openMerge({ merchants: rows, start,
    dropped: async (keep, merge) => { const { data, error } = await db.from('subscription_links').select('merchant_id,currency,amount'); if (error) throw new Error(error.message); return droppedLinks(data, keep, merge); },
    merge: (keep, merge) => db.rpc('merge_merchants', { keep, merge }) });
  const sync = () => {
    const p = new URLSearchParams({ ...(sort !== DEFAULT_SORT && { sort }), ...(q.trim() && { q: q.trim() }) }).toString();
    history.replaceState(null, '', `#merchants${p ? `?${p}` : ''}`);
  };
  const draw = () => {
    const shown = listMerchants(rows, { q, sort });
    if (shown.length) return list.replaceChildren(h('div', { class: 'card lrows' }, ...shown.map(m => row(m, onMerge))));
    stateEmpty(list, { title: tr('none', { q: q.trim() }), body: tr('none_b'), icon: 'store',
      action: h('button', { class: 'btn btn-secondary', type: 'button', text: tr('clear'), on: { click: () => { q = ''; search.value = ''; sync(); draw(); search.focus(); } } }) });
  };
  let timer;
  const search = h('input', { class: 'input', type: 'search', dir: 'auto', 'aria-label': tr('search'), placeholder: tr('search'), autocomplete: 'off', maxlength: '100', value: q,
    on: { input: e => { clearTimeout(timer); timer = setTimeout(() => { q = e.target.value; sync(); draw(); }, 200); } } });
  const sorter = combobox({ label: tr('sort'), value: sort, searchMin: 7, options: SORTS.map(s => ({ value: s, label: tr(s), labelAr: tr(s) })),
    onChange: v => { sort = v; sync(); draw(); } });
  body.replaceChildren(h('p', { class: 'small muted', text: tr('hint') }),
    h('div', { class: 'mtools', role: 'search' }, h('div', { class: 'field search' }, search), h('div', { class: 'field' }, sorter)), list);
  draw();
}

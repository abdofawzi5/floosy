// Settings > Tags tab: add, edit, enable/disable. No delete. Mounted by settings.js.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { colorField } from '../color-field.js';
import { openDialog, toast, dataChanged, stateError, dialogShell, field, errorBanner } from '../ui.js';
import { load, name, userCategories, isOn } from '../data.js';
import { cairoToday } from '../format.js';
import { rangeError, days, status as rStatus, overlapping, fmtRange } from './tag-range-calc.js';
import { tr as ctr, dlg, colored, cut, activeLinks, must, nameBlock, row, byDisabled } from './settings-common.js';

const T = {
  en: { tags_t: 'Tags',
    tags_h: 'Group spending across categories, such as Work or Trip. A transaction can have many tags.',
    add_tag: 'Add tag',
    tag_add: 'Add tag',
    tag_edit: 'Edit tag',
    used_tx: 'On {n} transactions',
    used_tx1: 'On 1 transaction',
    used_cat: '{n} categories',
    used_cat1: '1 category',
    used_acc: '{n} accounts',
    used_acc1: '1 account',
    used_none: 'Not used yet',
    no_tags: 'No tags yet',
    no_tags_b: 'Add one to group spending across categories.',
    tag_added: 'Tag “{n}” added.',
    tag_saved: 'Tag saved.',
    d_legend: 'Dates (optional)',
    d_help: 'For a trip or event. Leave both empty for an ordinary tag.',
    d_from: 'From', d_to: 'To', d_clear: 'Clear dates',
    d_both: 'Add both dates, or clear them.',
    d_order: 'The end date is before the start date.',
    d_invalid: 'Enter a valid date.',
    d_overlap: 'These dates overlap “{n}” ({r}). That’s fine: a purchase can carry both tags.',
    d_days: '{n} days', d_days2: '{n} days', d_days11: '{n} days', d_day1: 'One day only.',
    s_now: 'Now', s_upcoming: 'Upcoming', s_past: 'Past',
    d_off: 'Trip tags is off. Tags work as plain tags and dates are hidden. Your saved dates are kept. Turn it on under Features.',
    d_off_link: 'Open Features' },
  ar: { tags_t: 'الوسوم',
    tags_h: 'اجمع المصروفات عبر التصنيفات، مثل العمل أو الرحلة. يمكن أن يحمل المعاملة الواحدة عدة وسوم.',
    add_tag: 'إضافة وسم',
    tag_add: 'إضافة وسم',
    tag_edit: 'تعديل الوسم',
    used_tx: 'على {n} معاملة',
    used_tx1: 'على معاملة واحدة',
    used_cat: '{n} تصنيفات',
    used_cat1: 'تصنيف واحد',
    used_acc: '{n} حسابات',
    used_acc1: 'حساب واحد',
    used_none: 'غير مستخدم بعد',
    no_tags: 'لا توجد وسوم بعد',
    no_tags_b: 'أضف وسمًا لتجميع المصروفات عبر التصنيفات.',
    tag_added: 'تمت إضافة الوسم «{n}».',
    tag_saved: 'تم حفظ الوسم.',
    d_legend: 'التواريخ (اختياري)',
    d_help: 'لرحلة أو مناسبة. اترك الحقلين فارغين لوسم عادي.',
    d_from: 'من', d_to: 'إلى', d_clear: 'مسح التواريخ',
    d_both: 'أضف التاريخين، أو امسحهما.',
    d_order: 'تاريخ النهاية قبل تاريخ البداية.',
    d_invalid: 'أدخل تاريخًا صحيحًا.',
    d_overlap: 'هذه التواريخ تتقاطع مع «{n}» ({r}). لا مشكلة: يمكن أن تحمل المعاملة الوسمين.',
    d_days: '{n} أيام', d_days2: 'يومان', d_days11: '{n} يومًا', d_day1: 'يوم واحد فقط.',
    s_now: 'الآن', s_upcoming: 'قادم', s_past: 'منتهٍ',
    d_off: 'وسوم الرحلات متوقفة. تعمل الوسوم كوسوم عادية وتُخفى التواريخ. تواريخك المحفوظة باقية. فعّلها من المزايا.',
    d_off_link: 'فتح المزايا' },
};
const tr = (k, v) => (k in T[lang()] ? t(T, k, v) : ctr(k, v));

// Arabic plural: 2 = يومان, 11+ = يومًا (local; no shared plural helper exists).
const dayKey = n => (lang() === 'ar' ? (n === 2 ? 'd_days2' : n > 10 ? 'd_days11' : 'd_days') : 'd_days');

// One range per tag (UI rule, review 118): update the existing row, insert when none, delete when cleared.
function saveRange(tagId, mine, since, until) {
  const t = db.from('tag_ranges');
  if (!since) return mine ? t.delete().eq('id', mine.id) : Promise.resolve({});
  return mine ? t.update({ since, until }).eq('id', mine.id) : t.insert({ tag_id: tagId, since, until });
}

// ---------- tag dialog ----------
async function openTag(tag, ranges = [], dated = false) {
  let edit = !!tag;
  const { tags } = await load(), allTags = tags;
  const others = [...userCategories(), ...tags.filter(g => g.id !== tag?.id)].map(i => ({ name: name(i, lang()), color: i.color, hex: i.color_hex }));
  const en = h('input', { id: 't-en', class: 'input', dir: 'ltr', lang: 'en', maxlength: 40, autocomplete: 'off', value: tag?.name ?? '' });
  const ar = h('input', { id: 't-ar', class: 'input', dir: 'rtl', lang: 'ar', maxlength: 40, autocomplete: 'off', value: tag?.name_ar ?? '' });
  const fEn = field('t-en', tr('n_en'), en), fAr = field('t-ar', tr('n_ar'), ar);
  const preview = h('div', { class: 'cprev', 'aria-live': 'polite' });
  const form = h('form', { class: 'stack', novalidate: true });
  const refresh = () => preview.replaceChildren(colored(h('span', { class: 'tgdot' }, ico('tag')), cf.value().color, cf.value().hex),
    h('strong', { text: (lang() === 'ar' ? ar.value : en.value).trim() || '…' }));
  const cf = colorField({ name: 't-color', labelId: 't-color-l', color: tag?.color ?? 9, hex: tag?.color_hex, others });
  const mine = ranges.find(r => r.tag_id === tag?.id);
  const from = h('input', { id: 't-from', class: 'input drange-in', type: 'date', dir: 'ltr', value: mine?.since ?? '' });
  const to = h('input', { id: 't-to', class: 'input drange-in', type: 'date', dir: 'ltr', value: mine?.until ?? '', min: mine?.since ?? '' });
  const fFrom = field('t-from', tr('d_from'), from), fTo = field('t-to', tr('d_to'), to);
  const dErr = h('div', { class: 'err', role: 'alert', hidden: true }), dInfo = h('div', { class: 'stack', 'aria-live': 'polite' });
  const dateErr = () => rangeError(from.value, to.value);
  const showDates = () => {
    to.min = from.value;
    const e = dateErr();
    dErr.hidden = !e; dErr.replaceChildren(...(e ? [ico('warn'), h('span', { text: tr(`d_${e}`) })] : []));
    from.setAttribute('aria-invalid', String(!!e)); to.setAttribute('aria-invalid', String(!!e));
    dInfo.replaceChildren(...(e || !from.value ? [] : overlapping(ranges, tag?.id, from.value, to.value).map(r =>
      h('div', { class: 'notice info' }, ico('info'), h('p', { class: 'grow', text: tr('d_overlap', { n: name(tagById(r.tag_id), lang()), r: fmtRange(r.since, r.until, lang(), cairoToday()) }) })))));
  };
  const tagById = id => allTags.find(g => g.id === id) || {};
  const clear = h('button', { class: 'btn btn-ghost', type: 'button', text: tr('d_clear'), on: { click: () => { from.value = ''; to.value = ''; showDates(); from.focus(); } } });
  const dates = dated && h('fieldset', { class: 'drange' }, h('legend', { text: tr('d_legend') }), h('p', { class: 'small muted', text: tr('d_help') }),
    h('div', { class: 'drange-row' }, fFrom.node, fTo.node), dErr, dInfo, clear);
  if (dates) { from.addEventListener('input', showDates); to.addEventListener('input', showDates); showDates(); }
  const status = h('div'), saveBtn = h('button', { class: 'btn btn-primary', type: 'submit', text: tr('save') });
  form.addEventListener('input', refresh);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const nEn = en.value.trim(), nAr = ar.value.trim();
    const okEn = nEn.length > 0 && nEn.length <= 40, okAr = nAr.length > 0 && nAr.length <= 40;
    fEn.show(okEn ? '' : tr('e_en')); fAr.show(okAr ? '' : tr('e_ar'));
    if (!okEn) return en.focus();
    if (!okAr) return ar.focus();
    if (!cf.valid()) return cf.focus();
    const { color, hex } = cf.value();
    if (dates) { const e = dateErr(); if (e) { showDates(); return (e === 'both' && from.value ? to : from).focus(); } }
    const rec = { name: nEn, name_ar: nAr, color, color_hex: hex };
    const wasEdit = edit;
    saveBtn.disabled = true;
    const { data, error } = await (edit ? db.from('tags').update(rec).eq('id', tag.id).select('id') : db.from('tags').insert(rec).select('id'));
    if (!edit && !error && data?.length) { tag = { id: data[0].id }; edit = true; } // a retry after a range failure must not insert a second tag
    let rErr = null;
    if (!error && data?.length && dates) rErr = (await saveRange(data[0].id, mine, from.value, to.value)).error;
    saveBtn.disabled = false;
    if (rErr || error || !data?.length) { console.error(rErr || error); return status.replaceChildren(errorBanner(tr('fail'))); }
    dlg().close(); toast(tr(wasEdit ? 'tag_saved' : 'tag_added', { n: nEn })); dataChanged();
  });
  form.append(preview, fEn.node, fAr.node,
    h('div', { class: 'field' }, h('span', { class: 'lbl', id: 't-color-l', text: tr('f_color') }), cf.node),
    dates, status, h('div', { class: 'dlg-f' }, h('button', { class: 'btn btn-secondary', type: 'button', text: tr('cancel'), on: { click: () => dlg().close() } }), saveBtn));
  dialogShell(dlg(), tr(edit ? 'tag_edit' : 'tag_add'), form);
  refresh(); openDialog(dlg());
}

export async function render(el) {
  let data;
  const dated = isOn('trip_tags');
  try {
    const [{ tags }, ct, tt, at, tg] = await Promise.all([load(), db.from('category_tags').select('category_id,tag_id,since,until'), db.from('transaction_tags').select('tag_id'), db.from('account_tags').select('tag_id'),
      dated ? db.from('tag_ranges').select('id,tag_id,since,until') : { data: [] }]); // flag off: no extra query
    must(ct); must(tt); must(at); must(tg);
    data = { tags, links: ct.data, hand: tt.data, accs: at.data, ranges: tg.data };
  } catch (e) { console.error(e); return stateError(el, { onRetry: () => render(el) }); }
  const { tags, links, hand, accs, ranges } = data, activeAll = activeLinks(links);

  const tagRow = g => {
    const n = hand.filter(x => x.tag_id === g.id).length, cn = new Set(cut(activeAll, 'tag_id', g.id).map(x => x.category_id)).size, an = accs.filter(x => x.tag_id === g.id).length;
    const use = [n && (n === 1 ? tr('used_tx1') : tr('used_tx', { n })), cn && (cn === 1 ? tr('used_cat1') : tr('used_cat', { n: cn })), an && (an === 1 ? tr('used_acc1') : tr('used_acc', { n: an }))].filter(Boolean).join(' · ') || tr('used_none');
    const r = dated && ranges.find(x => x.tag_id === g.id), today = cairoToday();
    const when = r && h('span', { class: 'small muted drange-when' }, ico('calendar'), h('bdi', { text: fmtRange(r.since, r.until, lang(), today) }),
      ' · ', r.since === r.until ? tr('d_day1') : tr(dayKey(days(r.since, r.until)), { n: days(r.since, r.until) }),
      h('span', { class: `chip ${{ now: 'ok', upcoming: 'info', past: '' }[rStatus(r, today)]}`, text: tr(`s_${rStatus(r, today)}`) }));
    return row(colored(h('span', { class: 'tgdot' }, ico('tag')), g.color, g.color_hex), h('div', { class: 'info' }, nameBlock(g), when, h('span', { class: 'small muted', text: use })), g, 'tags', () => openTag(g, ranges, dated));
  };
  const sortedTags = [...tags].sort(byDisabled);

  el.replaceChildren(
    h('section', { class: 'card', 'aria-labelledby': 'h-tags' },
      h('div', { class: 'card-h' }, h('h2', { id: 'h-tags', text: tr('tags_t') }),
        h('button', { class: 'btn btn-primary', type: 'button', on: { click: () => openTag(null, ranges, dated) } }, ico('plus'), tr('add_tag'))),
      h('p', { class: 'small muted', text: tr('tags_h') }),
      !dated && h('div', { class: 'notice info' }, ico('info'), h('p', { class: 'grow' }, tr('d_off') + ' ', h('a', { href: '#settings?tab=features', text: tr('d_off_link') }))),
      sortedTags.length ? h('ul', { class: 'slist' }, sortedTags.map(tagRow))
        : h('div', { class: 'empty' }, h('div', { class: 'ill' }, ico('tag')), h('h3', { text: tr('no_tags') }), h('p', { class: 'muted', text: tr('no_tags_b') }))));
}

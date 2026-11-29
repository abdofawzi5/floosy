// Settings > Tags tab: add, edit, enable/disable. No delete. Mounted by settings.js.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { colorField } from '../color-field.js';
import { openDialog, toast, dataChanged, stateError } from '../ui.js';
import { load, name, userCategories } from '../data.js';
import { tr as ctr, dlg, colored, cut, activeLinks, must, shell, field, nameBlock, row, byDisabled } from './settings-common.js';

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
    used_none: 'Not used yet',
    no_tags: 'No tags yet',
    no_tags_b: 'Add one to group spending across categories.',
    tag_added: 'Tag “{n}” added.',
    tag_saved: 'Tag saved.' },
  ar: { tags_t: 'الوسوم',
    tags_h: 'اجمع المصروفات عبر التصنيفات، مثل العمل أو الرحلة. يمكن أن يحمل المعاملة الواحدة عدة وسوم.',
    add_tag: 'إضافة وسم',
    tag_add: 'إضافة وسم',
    tag_edit: 'تعديل الوسم',
    used_tx: 'على {n} معاملة',
    used_tx1: 'على معاملة واحدة',
    used_cat: '{n} تصنيفات',
    used_cat1: 'تصنيف واحد',
    used_none: 'غير مستخدم بعد',
    no_tags: 'لا توجد وسوم بعد',
    no_tags_b: 'أضف وسمًا لتجميع المصروفات عبر التصنيفات.',
    tag_added: 'تمت إضافة الوسم «{n}».',
    tag_saved: 'تم حفظ الوسم.' },
};
const tr = (k, v) => (k in T[lang()] ? t(T, k, v) : ctr(k, v));

// ---------- tag dialog ----------
async function openTag(tag) {
  const edit = !!tag;
  const { tags } = await load();
  const others = [...userCategories(), ...tags.filter(g => g.id !== tag?.id)].map(i => ({ name: name(i, lang()), color: i.color, hex: i.color_hex }));
  const en = h('input', { id: 't-en', class: 'input', dir: 'ltr', lang: 'en', maxlength: 40, autocomplete: 'off', value: tag?.name ?? '' });
  const ar = h('input', { id: 't-ar', class: 'input', dir: 'rtl', lang: 'ar', maxlength: 40, autocomplete: 'off', value: tag?.name_ar ?? '' });
  const fEn = field('t-en', tr('n_en'), en), fAr = field('t-ar', tr('n_ar'), ar);
  const preview = h('div', { class: 'cprev', 'aria-live': 'polite' });
  const form = h('form', { class: 'stack', novalidate: true });
  const refresh = () => preview.replaceChildren(colored(h('span', { class: 'tgdot' }, ico('tag')), cf.value().color, cf.value().hex),
    h('strong', { text: (lang() === 'ar' ? ar.value : en.value).trim() || '…' }));
  const cf = colorField({ name: 't-color', labelId: 't-color-l', color: tag?.color ?? 9, hex: tag?.color_hex, others });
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
    const rec = { name: nEn, name_ar: nAr, color, color_hex: hex };
    saveBtn.disabled = true;
    const { data, error } = await (edit ? db.from('tags').update(rec).eq('id', tag.id).select('id') : db.from('tags').insert(rec).select('id'));
    saveBtn.disabled = false;
    if (error || !data?.length) return status.replaceChildren(h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('p', { class: 'grow', text: tr('fail', { m: error?.message || '' }) })));
    dlg().close(); toast(tr(edit ? 'tag_saved' : 'tag_added', { n: nEn })); dataChanged();
  });
  form.append(preview, fEn.node, fAr.node,
    h('div', { class: 'field' }, h('span', { class: 'lbl', id: 't-color-l', text: tr('f_color') }), cf.node),
    status, h('div', { class: 'dlg-f' }, h('button', { class: 'btn btn-secondary', type: 'button', text: tr('cancel'), on: { click: () => dlg().close() } }), saveBtn));
  shell(tr(edit ? 'tag_edit' : 'tag_add'), form);
  refresh(); openDialog(dlg());
}

export async function render(el) {
  let data;
  try {
    const [{ tags }, ct, tt] = await Promise.all([load(), db.from('category_tags').select('category_id,tag_id,since,until'), db.from('transaction_tags').select('tag_id')]);
    must(ct); must(tt);
    data = { tags, links: ct.data, hand: tt.data };
  } catch (e) { console.error(e); return stateError(el, { onRetry: () => render(el) }); }
  const { tags, links, hand } = data, activeAll = activeLinks(links);

  const tagRow = g => {
    const n = hand.filter(x => x.tag_id === g.id).length, cn = new Set(cut(activeAll, 'tag_id', g.id).map(x => x.category_id)).size;
    const use = [n && (n === 1 ? tr('used_tx1') : tr('used_tx', { n })), cn && (cn === 1 ? tr('used_cat1') : tr('used_cat', { n: cn }))].filter(Boolean).join(' · ') || tr('used_none');
    return row(colored(h('span', { class: 'tgdot' }, ico('tag')), g.color, g.color_hex), h('div', { class: 'info' }, nameBlock(g), h('span', { class: 'small muted', text: use })), g, 'tags', () => openTag(g));
  };
  const sortedTags = [...tags].sort(byDisabled);

  el.replaceChildren(
    h('section', { class: 'card', 'aria-labelledby': 'h-tags' },
      h('div', { class: 'card-h' }, h('h2', { id: 'h-tags', text: tr('tags_t') }),
        h('button', { class: 'btn btn-primary', type: 'button', on: { click: () => openTag(null) } }, ico('plus'), tr('add_tag'))),
      h('p', { class: 'small muted', text: tr('tags_h') }),
      sortedTags.length ? h('ul', { class: 'slist' }, sortedTags.map(tagRow))
        : h('div', { class: 'empty' }, h('div', { class: 'ill' }, ico('tag')), h('h3', { text: tr('no_tags') }), h('p', { class: 'muted', text: tr('no_tags_b') }))));
}

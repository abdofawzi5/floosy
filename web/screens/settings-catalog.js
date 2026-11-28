// Settings: categories and tags (add, edit, enable/disable, tag a category). No delete anywhere. Mounted by settings.js.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, date, cairoToday } from '../format.js';
import { categoryIcon, CATEGORY_ICONS } from '../icons.js';
import { openDialog, toast, switchControl, tagChip, dataChanged, stateError } from '../ui.js';
import { load, name, palVar, pickable, userCategories } from '../data.js';

const T = {
  en: { cats_t: 'Categories', cats_h: 'Disabled categories are hidden from pickers. They stay on old transactions, in history and in charts. You can enable them again.',
    tags_t: 'Tags', tags_h: 'Group spending across categories, such as Work or Trip. A transaction can have many tags.',
    add_cat: 'Add category', add_tag: 'Add tag', edit: 'Edit', cancel: 'Cancel', save: 'Save', close: 'Close',
    cat_add: 'Add category', cat_edit: 'Edit category', tag_add: 'Add tag', tag_edit: 'Edit tag',
    n_en: 'Name in English', n_ar: 'Name in Arabic', e_en: 'Enter the English name (up to 40 characters).', e_ar: 'Enter the Arabic name (up to 40 characters).',
    f_icon: 'Icon', f_color: 'Colour', also: 'Also used by {n}', curated: 'Colours are picked from a set that stays readable in light and dark.',
    f_bud: 'Monthly budget (EGP)', bud_h: 'Leave empty for no budget.', e_bud: 'Enter a budget above zero, for example 5000, or leave it empty.',
    bud_on: 'Budget {a} a month', bud_none: 'No budget',
    ct: 'Tags on this category', ct_h: 'Every transaction in this category gets these tags.', ct_new: 'A new category has no past transactions, so its tags apply from now on.',
    ct_edit: 'Tag changes apply as soon as you answer.', ct_none: 'No tags yet. Add one under Tags.', from: 'from {d}',
    ask_add: 'Add “{g}” to {c}?', ask_rm: 'Remove “{g}” from {c}?', q_add: 'Apply to past and future transactions, or only future ones?', q_rm: 'Remove it from past and future transactions, or only future ones?',
    all: 'Past and future', fut: 'Only future',
    add_all: '{n} existing transactions in {c} get the tag now, and new ones too.', add_fut: 'Transactions from today on. Older ones are not changed.',
    rm_all: 'Removed from {n} existing transactions in {c}, and new ones will not get it.', rm_fut: 'Past transactions keep the tag. New ones will not get it.',
    tg_add: 'Tag “{g}” added to {c}.', tg_rm: 'Tag “{g}” removed from {c}.',
    used_tx: 'On {n} transactions', used_tx1: 'On 1 transaction', used_cat: '{n} categories', used_cat1: '1 category', used_none: 'Not used yet',
    no_tags: 'No tags yet', no_tags_b: 'Add one to group spending across categories.',
    cat_added: 'Category “{n}” added.', cat_saved: 'Category saved.', tag_added: 'Tag “{n}” added.', tag_saved: 'Tag saved.',
    off: '“{n}” disabled. Hidden from pickers; old transactions keep it.', on: '“{n}” enabled.',
    disabled: 'Disabled', fail: 'Couldn’t save: {m}', failed_tags: 'Category added, but its tags couldn’t be applied: {m}' },
  ar: { cats_t: 'التصنيفات', cats_h: 'التصنيفات المعطّلة تختفي من القوائم. وتبقى على المعاملات القديمة وفي السجل والرسوم. يمكنك تفعيلها من جديد.',
    tags_t: 'الوسوم', tags_h: 'اجمع المصروفات عبر التصنيفات، مثل العمل أو الرحلة. يمكن أن يحمل المعاملة الواحدة عدة وسوم.',
    add_cat: 'إضافة تصنيف', add_tag: 'إضافة وسم', edit: 'تعديل', cancel: 'إلغاء', save: 'حفظ', close: 'إغلاق',
    cat_add: 'إضافة تصنيف', cat_edit: 'تعديل التصنيف', tag_add: 'إضافة وسم', tag_edit: 'تعديل الوسم',
    n_en: 'الاسم بالإنجليزية', n_ar: 'الاسم بالعربية', e_en: 'أدخل الاسم بالإنجليزية (حتى 40 حرفًا).', e_ar: 'أدخل الاسم بالعربية (حتى 40 حرفًا).',
    f_icon: 'الأيقونة', f_color: 'اللون', also: 'مستخدم أيضًا في {n}', curated: 'الألوان من مجموعة تبقى واضحة في المظهرين الفاتح والداكن.',
    f_bud: 'الميزانية الشهرية (جنيه)', bud_h: 'اتركه فارغًا لعدم وجود ميزانية.', e_bud: 'أدخل ميزانية أكبر من صفر، مثلًا 5000، أو اتركها فارغة.',
    bud_on: 'ميزانية {a} شهريًا', bud_none: 'لا توجد ميزانية',
    ct: 'وسوم هذا التصنيف', ct_h: 'كل معاملة في هذا التصنيف تحصل على هذه الوسوم.', ct_new: 'التصنيف الجديد ليس له معاملات سابقة، لذلك تُطبَّق وسومه من الآن.',
    ct_edit: 'تُطبَّق تغييرات الوسوم بمجرد أن تجيب.', ct_none: 'لا توجد وسوم بعد. أضف واحدًا من الوسوم.', from: 'من {d}',
    ask_add: 'إضافة «{g}» إلى {c}؟', ask_rm: 'إزالة «{g}» من {c}؟', q_add: 'تطبيقه على المعاملات السابقة والقادمة، أم القادمة فقط؟', q_rm: 'إزالته من المعاملات السابقة والقادمة، أم القادمة فقط؟',
    all: 'السابقة والقادمة', fut: 'القادمة فقط',
    add_all: '{n} معاملة موجودة في {c} تحصل على الوسم الآن، وكذلك الجديدة.', add_fut: 'المعاملات من اليوم فصاعدًا. القديمة لا تتغير.',
    rm_all: 'يُزال من {n} معاملة موجودة في {c}، ولن تحصل عليه الجديدة.', rm_fut: 'تحتفظ المعاملات السابقة بالوسم. ولن تحصل عليه الجديدة.',
    tg_add: 'تمت إضافة الوسم «{g}» إلى {c}.', tg_rm: 'تمت إزالة الوسم «{g}» من {c}.',
    used_tx: 'على {n} معاملة', used_tx1: 'على معاملة واحدة', used_cat: '{n} تصنيفات', used_cat1: 'تصنيف واحد', used_none: 'غير مستخدم بعد',
    no_tags: 'لا توجد وسوم بعد', no_tags_b: 'أضف وسمًا لتجميع المصروفات عبر التصنيفات.',
    cat_added: 'تمت إضافة التصنيف «{n}».', cat_saved: 'تم حفظ التصنيف.', tag_added: 'تمت إضافة الوسم «{n}».', tag_saved: 'تم حفظ الوسم.',
    off: 'تم تعطيل «{n}». اختفى من القوائم وتحتفظ به المعاملات القديمة.', on: 'تم تفعيل «{n}».',
    disabled: 'معطّل', fail: 'تعذّر الحفظ: {m}', failed_tags: 'تمت إضافة التصنيف، لكن تعذّر تطبيق وسومه: {m}' },
};
const tr = (k, v) => t(T, k, v);

const COLORS = [['Violet', 'بنفسجي'], ['Green', 'أخضر'], ['Cyan', 'سماوي'], ['Pink', 'وردي'], ['Gold', 'ذهبي'], ['Plum', 'برقوقي'], ['Red', 'أحمر'], ['Teal', 'تركوازي'], ['Orange', 'برتقالي'], ['Blue', 'أزرق']];
const ICON_NAMES = { utensils: ['Food', 'طعام'], cart: ['Cart', 'عربة'], car: ['Car', 'سيارة'], zap: ['Bolt', 'برق'], heart: ['Heart', 'قلب'], bag: ['Bag', 'حقيبة'], sub: ['Repeat', 'تكرار'], terminal: ['Terminal', 'طرفية'],
  calendar: ['Calendar', 'تقويم'], gift: ['Gift', 'هدية'], home: ['Home', 'منزل'], plane: ['Plane', 'طائرة'], book: ['Book', 'كتاب'], coffee: ['Coffee', 'قهوة'], phone: ['Phone', 'هاتف'], card: ['Card', 'بطاقة'] };
const dlg = () => document.getElementById('dlg');
const BUD = /^\d+(\.\d{1,2})?$/;
// undefined = invalid, null = no budget.
const parseBud = raw => { const s = raw.trim().replace(/,/g, ''); return !s ? null : BUD.test(s) && Number(s) > 0 ? Number(s) : undefined; };
const colored = (el, c) => (el.style.setProperty('--c', palVar(c)), el);
const cut = (rows, key, id) => rows.filter(r => r[key] === id);
// A link is active today unless it ended on or before today. Cairo dates compare as strings.
const activeLinks = (links, today = cairoToday()) => links.filter(l => !l.until || l.until > today);

const must = ({ error }) => { if (error) throw new Error(error.message); };
const failToast = (e, key = 'fail') => { console.error(e); toast(tr(key, { m: e.message })); };

function shell(title, ...body) {
  dlg().replaceChildren(
    h('div', { class: 'dlg-h' }, h('h2', { id: 'dlg-title', text: title }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('close'), on: { click: () => dlg().close() } }, ico('x'))),
    h('div', { class: 'dlg-b' }, ...body));
}

// A labelled field with an inline error (warning icon + text). check() returns an error message or ''.
function field(id, label, control, { help } = {}) {
  const err = h('span', { class: 'err', id: `${id}-e`, role: 'alert', hidden: true }, ico('warn'), h('span'));
  const describe = [help && `${id}-h`].filter(Boolean).join(' ');
  if (describe) control.setAttribute('aria-describedby', describe);
  const show = msg => {
    control.setAttribute('aria-invalid', String(!!msg));
    control.setAttribute('aria-describedby', [describe, msg && `${id}-e`].filter(Boolean).join(' '));
    err.hidden = !msg; err.lastChild.textContent = msg || '';
  };
  return { show, node: h('div', { class: 'field' }, h('label', { for: id, text: label }), control, help && h('span', { class: 'help', id: `${id}-h`, text: help }), err) };
}

// Native radio group of 48px faces. face(value) builds the visible face.
function radios(groupName, labelId, items, current, onChange) {
  return h('div', { class: 'opts', role: 'radiogroup', 'aria-labelledby': labelId },
    ...items.map(([value, face, label]) => h('label', { class: 'opt' },
      h('input', { type: 'radio', name: groupName, value: String(value), checked: String(current) === String(value), on: { change: onChange } }),
      face, h('span', { class: 'tick' }, ico('check')), h('span', { class: 'sr', text: label }))));
}
const colorRadios = (groupName, labelId, current, onChange) => radios(groupName, labelId,
  COLORS.map(([en, ar], i) => { const f = h('span', { class: 'face sw-face' }); f.style.background = palVar(i); return [i, f, lang() === 'ar' ? ar : en]; }), current, onChange);
const checked = (form, n) => form.querySelector(`[name="${n}"]:checked`).value;

const nameBlock = (item, l = lang()) => {
  const other = l === 'ar' ? item.name : item.name_ar;
  return h('span', { class: 'nm' }, h('strong', { text: name(item, l) }), other && other !== name(item, l) && h('span', { class: 'small muted', text: other, lang: l === 'ar' ? 'en' : 'ar' }));
};

async function setDisabled(table, item, enabled) {
  const { data, error } = await db.from(table).update({ disabled: !enabled }).eq('id', item.id).select('id');
  if (error || !data?.length) { failToast(new Error(error?.message || 'No row changed.')); throw new Error('failed'); }
  toast(tr(enabled ? 'on' : 'off', { n: name(item, lang()) }));
  dataChanged();
}

// ---------- category dialog ----------
async function catTagState(catId) {
  const { data, error } = await db.from('category_tags').select('category_id,tag_id,since,until').eq('category_id', catId);
  if (error) throw new Error(error.message);
  return data;
}

async function openCategory(cat, links) {
  const { tags, categories } = await load();
  const edit = !!cat;
  const usedColors = new Set(userCategories().map(c => c.color));
  const color0 = cat?.color ?? [...COLORS.keys()].find(i => !usedColors.has(i)) ?? 0;
  const draft = new Set();          // tags chosen for a new category
  let mine = links;                 // category_tags rows of this category (edit only)

  const en = h('input', { id: 'c-en', class: 'input', dir: 'ltr', lang: 'en', maxlength: 40, autocomplete: 'off', value: cat?.name ?? '' });
  const ar = h('input', { id: 'c-ar', class: 'input', dir: 'rtl', lang: 'ar', maxlength: 40, autocomplete: 'off', value: cat?.name_ar ?? '' });
  const bud = h('input', { id: 'c-bud', class: 'input', inputmode: 'decimal', autocomplete: 'off', dir: 'ltr', placeholder: '0.00', value: cat?.monthly_budget_egp != null ? Number(cat.monthly_budget_egp) : '' });
  const fEn = field('c-en', tr('n_en'), en), fAr = field('c-ar', tr('n_ar'), ar), fBud = field('c-bud', tr('f_bud'), bud, { help: tr('bud_h') });

  const preview = h('div', { class: 'cprev', 'aria-live': 'polite' });
  const colorHint = h('span', { class: 'help', 'aria-live': 'polite' });
  const form = h('form', { class: 'stack', novalidate: true });
  const refresh = () => {
    const color = Number(checked(form, 'c-color')), icon = checked(form, 'c-icon'), b = parseBud(bud.value);
    const nm = (lang() === 'ar' ? ar.value : en.value).trim() || '…';
    preview.replaceChildren(colored(h('span', { class: 'cico' }, categoryIcon(icon)), color), h('strong', { text: nm }),
      b !== undefined && h('span', { class: 'small muted', id: 'c-bud-p', text: b === null ? tr('bud_none') : tr('bud_on', { a: money(b, 'EGP', lang()) }) }));
    const others = categories.filter(c => c.color === color && c.id !== cat?.id && c.type !== 'income').map(c => name(c, lang()));
    colorHint.textContent = others.length ? tr('also', { n: others.join(lang() === 'ar' ? '، ' : ', ') }) : '';
  };

  const iconBox = radios('c-icon', 'c-icon-l', CATEGORY_ICONS.map(n => [n, h('span', { class: 'face' }, categoryIcon(n)), ICON_NAMES[n][lang() === 'ar' ? 1 : 0]]), cat?.icon ?? CATEGORY_ICONS[0], refresh);
  const colorBox = colorRadios('c-color', 'c-color-l', color0, refresh);

  // Tags on this category: toggle chips. Edit asks the past/future question; new just collects a draft.
  const tagBox = h('div', { id: 'c-tags', role: 'group', 'aria-labelledby': 'ct-l' });
  const onTags = () => (edit ? new Set(activeLinks(mine).map(l => l.tag_id)) : draft);
  const drawTags = focusId => {
    const on = onTags(), list = pickable(tags, null).filter(g => !g.disabled || on.has(g.id));
    tagBox.replaceChildren(list.length ? h('div', { class: 'tgpick' }, ...list.map(g => {
      const b = h('button', { type: 'button', class: 'tgb', 'aria-pressed': String(on.has(g.id)), 'data-tag': g.id,
        on: { click: () => (edit ? ask(g, !on.has(g.id)) : (draft.has(g.id) ? draft.delete(g.id) : draft.add(g.id), drawTags(g.id))) } },
        ico(on.has(g.id) ? 'check' : 'plus'), name(g, lang()), g.disabled && h('span', { class: 'off', text: tr('disabled') }));
      return colored(b, g.color);
    })) : h('p', { class: 'muted small', text: tr('ct_none') }));
    if (focusId) tagBox.querySelector(`[data-tag="${CSS.escape(focusId)}"]`)?.focus();
  };

  async function ask(g, add) {
    const c = name(cat, lang()), gn = name(g, lang());
    const { count } = await db.from('v_transactions').select('id', { count: 'exact', head: true }).eq('category_id', cat.id);
    const apply = async past => {
      const { error } = await db.rpc('set_category_tag', { p_category: cat.id, p_tag: g.id, p_add: add, p_past: past });
      if (error) { failToast(new Error(error.message)); return drawTags(g.id); }
      try { mine = await catTagState(cat.id); } catch (e) { failToast(e); }
      drawTags(g.id); toast(tr(add ? 'tg_add' : 'tg_rm', { g: gn, c })); dataChanged();
    };
    const k = add ? 'add' : 'rm', n = String(count ?? 0);
    const opt = (cls, label, hint, past) => h('div', {}, h('button', { class: `btn ${cls} block`, type: 'button', text: label, on: { click: () => apply(past) } }), h('p', { class: 'small muted', text: hint }));
    tagBox.replaceChildren(h('div', { class: 'ask', role: 'group', 'aria-labelledby': 'ask-t' },
      h('p', { id: 'ask-t' }, h('strong', { text: tr(add ? 'ask_add' : 'ask_rm', { g: gn, c }) })), h('p', { text: tr(add ? 'q_add' : 'q_rm') }),
      h('div', { class: 'askopts' }, opt('btn-primary', tr('all'), tr(`${k}_all`, { n, c }), true), opt('btn-secondary', tr('fut'), tr(`${k}_fut`), false)),
      h('button', { class: 'btn btn-ghost', type: 'button', text: tr('cancel'), on: { click: () => drawTags(g.id) } })));
    tagBox.querySelector('.ask .btn')?.focus();
  }

  const status = h('div');
  const saveBtn = h('button', { class: 'btn btn-primary', type: 'submit', text: tr('save') });
  form.addEventListener('input', refresh);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const nEn = en.value.trim(), nAr = ar.value.trim(), b = parseBud(bud.value);
    const okEn = nEn.length > 0 && nEn.length <= 40, okAr = nAr.length > 0 && nAr.length <= 40;
    fEn.show(okEn ? '' : tr('e_en')); fAr.show(okAr ? '' : tr('e_ar')); fBud.show(b === undefined ? tr('e_bud') : '');
    const first = [[okEn, en], [okAr, ar], [b !== undefined, bud]].find(([ok]) => !ok);
    if (first) return first[1].focus();
    const rec = { name: nEn, name_ar: nAr, icon: checked(form, 'c-icon'), color: Number(checked(form, 'c-color')), monthly_budget_egp: b };
    saveBtn.disabled = true;
    const q = edit ? db.from('categories').update(rec).eq('id', cat.id).select('id') : db.from('categories').insert(rec).select('id');
    const { data, error } = await q;
    saveBtn.disabled = false;
    if (error || !data?.length) return status.replaceChildren(h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('p', { class: 'grow', text: tr('fail', { m: error?.message || '' }) })));
    dlg().close();
    toast(tr(edit ? 'cat_saved' : 'cat_added', { n: nEn }));
    if (!edit && draft.size) { // a new category has no past: tags apply from now on
      for (const id of draft) {
        const r = await db.rpc('set_category_tag', { p_category: data[0].id, p_tag: id, p_add: true, p_past: false });
        if (r.error) { failToast(new Error(r.error.message), 'failed_tags'); break; }
      }
    }
    dataChanged();
  });

  form.append(preview, fEn.node, fAr.node,
    h('div', { class: 'field' }, h('span', { class: 'lbl', id: 'c-icon-l', text: tr('f_icon') }), iconBox),
    h('div', { class: 'field' }, h('span', { class: 'lbl', id: 'c-color-l', text: tr('f_color') }), colorBox, colorHint, h('span', { class: 'help', text: tr('curated') })),
    fBud.node,
    h('div', { class: 'field' }, h('span', { class: 'lbl', id: 'ct-l', text: tr('ct') }), h('span', { class: 'help', text: `${tr('ct_h')} ${tr(edit ? 'ct_edit' : 'ct_new')}` }), tagBox),
    status,
    h('div', { class: 'dlg-f' }, h('button', { class: 'btn btn-secondary', type: 'button', text: tr('cancel'), on: { click: () => dlg().close() } }), saveBtn));
  shell(tr(edit ? 'cat_edit' : 'cat_add'), form);
  refresh(); drawTags();
  openDialog(dlg());
}

// ---------- tag dialog ----------
function openTag(tag) {
  const edit = !!tag;
  const en = h('input', { id: 't-en', class: 'input', dir: 'ltr', lang: 'en', maxlength: 40, autocomplete: 'off', value: tag?.name ?? '' });
  const ar = h('input', { id: 't-ar', class: 'input', dir: 'rtl', lang: 'ar', maxlength: 40, autocomplete: 'off', value: tag?.name_ar ?? '' });
  const fEn = field('t-en', tr('n_en'), en), fAr = field('t-ar', tr('n_ar'), ar);
  const preview = h('div', { class: 'cprev', 'aria-live': 'polite' });
  const form = h('form', { class: 'stack', novalidate: true });
  const refresh = () => preview.replaceChildren(colored(h('span', { class: 'tgdot' }, ico('tag')), Number(checked(form, 't-color'))),
    h('strong', { text: (lang() === 'ar' ? ar.value : en.value).trim() || '…' }));
  const colorBox = colorRadios('t-color', 't-color-l', tag?.color ?? 9, refresh);
  const status = h('div'), saveBtn = h('button', { class: 'btn btn-primary', type: 'submit', text: tr('save') });
  form.addEventListener('input', refresh);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const nEn = en.value.trim(), nAr = ar.value.trim();
    const okEn = nEn.length > 0 && nEn.length <= 40, okAr = nAr.length > 0 && nAr.length <= 40;
    fEn.show(okEn ? '' : tr('e_en')); fAr.show(okAr ? '' : tr('e_ar'));
    if (!okEn) return en.focus();
    if (!okAr) return ar.focus();
    const rec = { name: nEn, name_ar: nAr, color: Number(checked(form, 't-color')) };
    saveBtn.disabled = true;
    const { data, error } = await (edit ? db.from('tags').update(rec).eq('id', tag.id).select('id') : db.from('tags').insert(rec).select('id'));
    saveBtn.disabled = false;
    if (error || !data?.length) return status.replaceChildren(h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('p', { class: 'grow', text: tr('fail', { m: error?.message || '' }) })));
    dlg().close(); toast(tr(edit ? 'tag_saved' : 'tag_added', { n: nEn })); dataChanged();
  });
  form.append(preview, fEn.node, fAr.node,
    h('div', { class: 'field' }, h('span', { class: 'lbl', id: 't-color-l', text: tr('f_color') }), colorBox, h('span', { class: 'help', text: tr('curated') })),
    status, h('div', { class: 'dlg-f' }, h('button', { class: 'btn btn-secondary', type: 'button', text: tr('cancel'), on: { click: () => dlg().close() } }), saveBtn));
  shell(tr(edit ? 'tag_edit' : 'tag_add'), form);
  refresh(); openDialog(dlg());
}

// ---------- screen ----------
export async function render(el) {
  let data;
  try {
    const [{ categories, tags }, ct, tt] = await Promise.all([load(), db.from('category_tags').select('category_id,tag_id,since,until'), db.from('transaction_tags').select('tag_id')]);
    must(ct); must(tt);
    data = { categories, tags, links: ct.data, hand: tt.data };
  } catch (e) { console.error(e); return stateError(el, { onRetry: () => render(el) }); }
  const { tags, links, hand } = data, today = cairoToday(), l = lang();
  const byDisabled = (a, b) => Number(a.disabled) - Number(b.disabled);
  const cats = [...userCategories()].sort(byDisabled);
  const activeAll = activeLinks(links, today);

  const row = (lead, info, item, table, onEdit) => h('li', { class: 'srow' }, lead, info,
    h('div', { class: 'ctl' }, switchControl({ name: name(item, l), on: !item.disabled, onChange: next => setDisabled(table, item, next) }),
      h('button', { class: 'btn btn-secondary', type: 'button', 'aria-label': `${tr('edit')} · ${name(item, l)}`, on: { click: onEdit } }, ico('edit'), tr('edit'))));

  const catRow = c => {
    const b = c.monthly_budget_egp;
    const mine = activeLinks(cut(links, 'category_id', c.id), today).map(x => {
      const g = tags.find(y => y.id === x.tag_id);
      return g && h('span', { class: 'tgwrap' }, tagChip(g), x.since && h('span', { class: 'small muted', text: tr('from', { d: date(x.since, l) }) }));
    });
    return row(colored(h('span', { class: 'cico' }, categoryIcon(c.icon)), c.color),
      h('div', { class: 'info' }, nameBlock(c), h('span', { class: 'small muted',  text: b != null ? tr('bud_on', { a: money(Number(b), 'EGP', l) }) : tr('bud_none') }), h('span', { class: 'rowtags' }, mine)),
      c, 'categories', () => openCategory(c, cut(links, 'category_id', c.id)));
  };

  const tagRow = g => {
    const n = hand.filter(x => x.tag_id === g.id).length, cn = new Set(cut(activeAll, 'tag_id', g.id).map(x => x.category_id)).size;
    const use = [n && (n === 1 ? tr('used_tx1') : tr('used_tx', { n })), cn && (cn === 1 ? tr('used_cat1') : tr('used_cat', { n: cn }))].filter(Boolean).join(' · ') || tr('used_none');
    return row(colored(h('span', { class: 'tgdot' }, ico('tag')), g.color), h('div', { class: 'info' }, nameBlock(g), h('span', { class: 'small muted', text: use })), g, 'tags', () => openTag(g));
  };
  const sortedTags = [...tags].sort(byDisabled);

  el.replaceChildren(
    h('section', { class: 'card', 'aria-labelledby': 'h-cats' },
      h('div', { class: 'card-h' }, h('h2', { id: 'h-cats', text: tr('cats_t') }),
        h('button', { class: 'btn btn-primary', type: 'button', on: { click: () => openCategory(null, []) } }, ico('plus'), tr('add_cat'))),
      h('p', { class: 'small muted', text: tr('cats_h') }), h('ul', { class: 'slist' }, cats.map(catRow))),
    h('section', { class: 'card', 'aria-labelledby': 'h-tags' },
      h('div', { class: 'card-h' }, h('h2', { id: 'h-tags', text: tr('tags_t') }),
        h('button', { class: 'btn btn-primary', type: 'button', on: { click: () => openTag(null) } }, ico('plus'), tr('add_tag'))),
      h('p', { class: 'small muted', text: tr('tags_h') }),
      sortedTags.length ? h('ul', { class: 'slist' }, sortedTags.map(tagRow))
        : h('div', { class: 'empty' }, h('div', { class: 'ill' }, ico('tag')), h('h3', { text: tr('no_tags') }), h('p', { class: 'muted', text: tr('no_tags_b') }))));
}

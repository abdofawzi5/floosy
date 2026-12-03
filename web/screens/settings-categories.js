// Settings > Categories tab: add, edit, enable/disable, tag a category. No delete. Mounted by settings.js.
import { h, ico, kids } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, date, cairoToday } from '../format.js';
import { categoryIcon, CATEGORY_ICONS } from '../icons.js';
import { colorField } from '../color-field.js';
import { iconPicker } from '../dialogs/icon-picker.js';
import { openDialog, toast, tagChip, dataChanged, stateError, dialogShell, dialogFooter, field, errorBanner, disclosure } from '../ui.js';
import { load, name, pickable, userCategories } from '../data.js';
import { tr as ctr, dlg, colored, cut, activeLinks, must, failToast, nameBlock, row, byDisabled } from './settings-common.js';

const T = {
  en: { cats_t: 'Categories',
    cats_h: 'Disabled categories are hidden from pickers. They stay on old transactions, in history and in charts. You can enable them again.',
    add_cat: 'Add category',
    cat_add: 'Add category',
    cat_edit: 'Edit category',
    f_icon: 'Icon',
    pk_choose: 'Choose',
    pk_change: 'Change icon, now {n}',
    f_bud: 'Monthly budget (EGP)',
    bud_h: 'Leave empty for no budget.',
    e_bud: 'Enter a budget above zero, for example 5000, or leave it empty.',
    bud_on: 'Budget {a} a month',
    bud_none: 'No budget',
    ct: 'Tags on this category',
    ct_h: 'Every transaction in this category gets these tags.',
    ct_new: 'A new category has no past transactions, so its tags apply from now on.',
    ct_edit: 'Tag changes apply as soon as you answer.',
    ct_none: 'No tags yet. Add one under Tags.',
    from: 'from {d}',
    ask_add: 'Add “{g}” to {c}?',
    ask_rm: 'Remove “{g}” from {c}?',
    q_add: 'Apply to past and future transactions, or only future ones?',
    q_rm: 'Remove it from past and future transactions, or only future ones?',
    all: 'Past and future',
    fut: 'Only future',
    add_all: '{n} existing transactions in {c} get the tag now, and new ones too.',
    add_fut: 'Transactions from today on. Older ones are not changed.',
    rm_all: 'Removed from {n} existing transactions in {c}, and new ones will not get it.',
    rm_fut: 'Past transactions keep the tag. New ones will not get it.',
    tg_add: 'Tag “{g}” added to {c}.',
    tg_rm: 'Tag “{g}” removed from {c}.',
    cat_added: 'Category “{n}” added.',
    cat_saved: 'Category saved.',
    failed_tags: 'Category added, but its tags couldn’t be applied. Try again.' },
  ar: { cats_t: 'التصنيفات',
    cats_h: 'التصنيفات المعطّلة تختفي من القوائم. وتبقى على المعاملات القديمة وفي السجل والرسوم. يمكنك تفعيلها من جديد.',
    add_cat: 'إضافة تصنيف',
    cat_add: 'إضافة تصنيف',
    cat_edit: 'تعديل التصنيف',
    f_icon: 'الأيقونة',
    pk_choose: 'اختيار',
    pk_change: 'تغيير الأيقونة، الحالية {n}',
    f_bud: 'الميزانية الشهرية (جنيه)',
    bud_h: 'اتركه فارغًا لعدم وجود ميزانية.',
    e_bud: 'أدخل ميزانية أكبر من صفر، مثلًا 5000، أو اتركها فارغة.',
    bud_on: 'ميزانية {a} شهريًا',
    bud_none: 'لا توجد ميزانية',
    ct: 'وسوم هذا التصنيف',
    ct_h: 'كل معاملة في هذا التصنيف تحصل على هذه الوسوم.',
    ct_new: 'التصنيف الجديد ليس له معاملات سابقة، لذلك تُطبَّق وسومه من الآن.',
    ct_edit: 'تُطبَّق تغييرات الوسوم بمجرد أن تجيب.',
    ct_none: 'لا توجد وسوم بعد. أضف واحدًا من الوسوم.',
    from: 'من {d}',
    ask_add: 'إضافة «{g}» إلى {c}؟',
    ask_rm: 'إزالة «{g}» من {c}؟',
    q_add: 'تطبيقه على المعاملات السابقة والقادمة، أم القادمة فقط؟',
    q_rm: 'إزالته من المعاملات السابقة والقادمة، أم القادمة فقط؟',
    all: 'السابقة والقادمة',
    fut: 'القادمة فقط',
    add_all: '{n} معاملة موجودة في {c} تحصل على الوسم الآن، وكذلك الجديدة.',
    add_fut: 'المعاملات من اليوم فصاعدًا. القديمة لا تتغير.',
    rm_all: 'يُزال من {n} معاملة موجودة في {c}، ولن تحصل عليه الجديدة.',
    rm_fut: 'تحتفظ المعاملات السابقة بالوسم. ولن تحصل عليه الجديدة.',
    tg_add: 'تمت إضافة الوسم «{g}» إلى {c}.',
    tg_rm: 'تمت إزالة الوسم «{g}» من {c}.',
    cat_added: 'تمت إضافة التصنيف «{n}».',
    cat_saved: 'تم حفظ التصنيف.',
    failed_tags: 'تمت إضافة التصنيف، لكن تعذّر تطبيق وسومه. حاول مرة أخرى.' },
};
const tr = (k, v) => (k in T[lang()] ? t(T, k, v) : ctr(k, v));

const ICON_NAMES = { utensils: ['Food', 'طعام'], cart: ['Cart', 'عربة'], car: ['Car', 'سيارة'], zap: ['Bolt', 'برق'], heart: ['Heart', 'قلب'], bag: ['Bag', 'حقيبة'], sub: ['Repeat', 'تكرار'], terminal: ['Terminal', 'طرفية'],
  calendar: ['Calendar', 'تقويم'], gift: ['Gift', 'هدية'], home: ['Home', 'منزل'], plane: ['Plane', 'طائرة'], book: ['Book', 'كتاب'], coffee: ['Coffee', 'قهوة'], phone: ['Phone', 'هاتف'], card: ['Card', 'بطاقة'] };
const BUD = /^\d+(\.\d{1,2})?$/;
// undefined = invalid, null = no budget.
const parseBud = raw => { const s = raw.trim().replace(/,/g, ''); return !s ? null : BUD.test(s) && Number(s) > 0 ? Number(s) : undefined; };
// ---------- category dialog ----------
async function catTagState(catId) {
  const { data, error } = await db.from('category_tags').select('category_id,tag_id,since,until').eq('category_id', catId);
  if (error) throw new Error(error.message);
  return data;
}

async function openCategory(cat, links) {
  const { tags } = await load();
  const edit = !!cat;
  const usedColors = new Set(userCategories().map(c => c.color));
  const color0 = cat?.color ?? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find(i => !usedColors.has(i)) ?? 0;
  const others = [...userCategories().filter(c => c.id !== cat?.id), ...tags].map(i => ({ name: name(i, lang()), color: i.color, hex: i.color_hex }));
  let icon = cat?.icon ?? CATEGORY_ICONS[0];
  const draft = new Set();          // tags chosen for a new category
  let mine = links;                 // category_tags rows of this category (edit only)

  const en = h('input', { id: 'c-en', class: 'input', dir: 'ltr', lang: 'en', maxlength: 40, autocomplete: 'off', value: cat?.name ?? '' });
  const ar = h('input', { id: 'c-ar', class: 'input', dir: 'rtl', lang: 'ar', maxlength: 40, autocomplete: 'off', value: cat?.name_ar ?? '' });
  const bud = h('input', { id: 'c-bud', class: 'input', inputmode: 'decimal', autocomplete: 'off', dir: 'ltr', placeholder: '0.00', 'aria-describedby': 'c-bud-h', value: cat?.monthly_budget_egp != null ? Number(cat.monthly_budget_egp) : '' });
  const fEn = field('c-en', tr('n_en'), en), fAr = field('c-ar', tr('n_ar'), ar), fBud = field('c-bud', tr('f_bud'), bud, { help: tr('bud_h') });

  const preview = h('div', { class: 'cprev', 'aria-live': 'polite' });
  const form = h('form', { class: 'stack', novalidate: true });
  const refresh = () => {
    const { color, hex } = cf.value(), b = parseBud(bud.value);
    const nm = (lang() === 'ar' ? ar.value : en.value).trim() || '…';
    preview.replaceChildren(...kids(colored(h('span', { class: 'cico' }, categoryIcon(icon)), color, hex), h('strong', { text: nm }),
      b !== undefined && h('span', { class: 'small muted', id: 'c-bud-p', text: b === null ? tr('bud_none') : tr('bud_on', { a: money(b, 'EGP', lang()) }) })));
  };

  const cf = colorField({ name: 'c-color', labelId: 'c-color-l', color: color0, hex: cat?.color_hex, others });
  const iconLabel = () => ICON_NAMES[icon]?.[lang() === 'ar' ? 1 : 0] ?? icon;
  const iconFace = h('span', { class: 'face' }), iconName = h('strong', { class: 'grow' });
  const iconBtn = h('button', { class: 'btn btn-secondary', type: 'button' });
  // Inline picker (A:D-2): built on first open, closes after a pick.
  const iconPanel = h('div', { class: 'ip-wrap', hidden: true });
  let picker;
  disclosure(iconBtn, iconPanel, { onToggle: open => {
    if (open && !picker) { picker = iconPicker({ current: icon, onPick: v => { icon = v; drawIcon(); refresh(); iconBtn.click(); iconBtn.focus(); } }); iconPanel.append(picker.node); }
    if (open) picker?.start();
  } });
  const drawIcon = () => {
    iconFace.replaceChildren(categoryIcon(icon)); iconName.textContent = iconLabel();
    iconBtn.textContent = tr('pk_choose'); iconBtn.setAttribute('aria-label', tr('pk_change', { n: iconLabel() }));
  };
  drawIcon();

  // Tags on this category: toggle chips. Edit asks the past/future question; new just collects a draft.
  const tagBox = h('div', { id: 'c-tags', role: 'group', 'aria-labelledby': 'ct-l' });
  const onTags = () => (edit ? new Set(activeLinks(mine).map(l => l.tag_id)) : draft);
  const drawTags = focusId => {
    const on = onTags(), list = pickable(tags, null).filter(g => !g.disabled || on.has(g.id));
    tagBox.replaceChildren(list.length ? h('div', { class: 'tgpick' }, ...list.map(g => {
      const b = h('button', { type: 'button', class: 'tgb', 'aria-pressed': String(on.has(g.id)), 'data-tag': g.id,
        on: { click: () => (edit ? ask(g, !on.has(g.id)) : (draft.has(g.id) ? draft.delete(g.id) : draft.add(g.id), drawTags(g.id))) } },
        ico(on.has(g.id) ? 'check' : 'plus'), name(g, lang()), g.disabled && h('span', { class: 'off', text: tr('disabled') }));
      return colored(b, g.color, g.color_hex);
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
    const first = [[okEn, en], [okAr, ar], [cf.valid(), { focus: cf.focus }], [b !== undefined, bud]].find(([ok]) => !ok);
    if (first) return first[1].focus();
    const { color, hex } = cf.value();
    const rec = { name: nEn, name_ar: nAr, icon, color, color_hex: hex, monthly_budget_egp: b };
    saveBtn.disabled = true;
    const q = edit ? db.from('categories').update(rec).eq('id', cat.id).select('id') : db.from('categories').insert(rec).select('id');
    const { data, error } = await q;
    saveBtn.disabled = false;
    if (error || !data?.length) { console.error(error); return status.replaceChildren(errorBanner(tr('fail'))); }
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
    h('div', { class: 'field' }, h('span', { class: 'lbl', id: 'c-icon-l', text: tr('f_icon') }), h('div', { class: 'icofield' }, iconFace, iconName, iconBtn), iconPanel),
    h('div', { class: 'field' }, h('span', { class: 'lbl', id: 'c-color-l', text: tr('f_color') }), cf.node),
    fBud.node,
    h('div', { class: 'field' }, h('span', { class: 'lbl', id: 'ct-l', text: tr('ct') }), h('span', { class: 'help', text: `${tr('ct_h')} ${tr(edit ? 'ct_edit' : 'ct_new')}` }), tagBox),
    status,
    dialogFooter(dlg(), { primary: saveBtn }));
  dialogShell(dlg(), tr(edit ? 'cat_edit' : 'cat_add'), form);
  refresh(); drawTags();
  openDialog(dlg());
}

export async function render(el) {
  let data;
  try {
    const [{ tags }, ct] = await Promise.all([load(), db.from('category_tags').select('category_id,tag_id,since,until')]);
    must(ct);
    data = { tags, links: ct.data };
  } catch (e) { console.error(e); return stateError(el, { onRetry: () => render(el) }); }
  const { tags, links } = data, today = cairoToday(), l = lang();
  const cats = [...userCategories()].sort(byDisabled);

  const catRow = c => {
    const b = c.monthly_budget_egp;
    const mine = activeLinks(cut(links, 'category_id', c.id), today).map(x => {
      const g = tags.find(y => y.id === x.tag_id);
      return g && h('span', { class: 'tgwrap' }, tagChip(g), x.since && h('span', { class: 'small muted', text: tr('from', { d: date(x.since, l) }) }));
    });
    return row(colored(h('span', { class: 'cico' }, categoryIcon(c.icon)), c.color, c.color_hex),
      h('div', { class: 'info' }, nameBlock(c), h('span', { class: 'small muted',  text: b != null ? tr('bud_on', { a: money(Number(b), 'EGP', l) }) : tr('bud_none') }), h('span', { class: 'rowtags' }, mine)),
      c, 'categories', () => openCategory(c, cut(links, 'category_id', c.id)));
  };

  el.replaceChildren(
    h('section', { class: 'card', 'aria-labelledby': 'h-cats' },
      h('div', { class: 'card-h' }, h('h2', { id: 'h-cats', text: tr('cats_t') }),
        h('button', { class: 'btn btn-primary', type: 'button', on: { click: () => openCategory(null, []) } }, ico('plus'), tr('add_cat'))),
      h('p', { class: 'small muted', text: tr('cats_h') }), h('ul', { class: 'slist' }, cats.map(catRow))));
}

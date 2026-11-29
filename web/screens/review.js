// Review: sort uncategorised merchants (v_review) one by one, in bulk, or by making a rule.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, date } from '../format.js';
import { bidi, stateLoading, stateEmpty, stateError, toast, dataChanged } from '../ui.js';
import { combobox } from '../combobox.js';
import { load, category, name, pickable, userCategories, merchantName } from '../data.js';

const T = {
  en: { title: 'Review', sub: 'Sort each merchant once. Its past and future charges follow.', empty: 'All caught up', empty_b: 'Every merchant has a category.',
    charges: '{n} charges', charge1: '1 charge', last_seen: 'last seen {d}', example: 'Example message', assign: 'Assign', make_rule: 'Make a rule',
    pick: 'Choose a category', choose: 'Choose…', sel_all: 'Select all', n_sel: '{n} selected', assign_sel: 'Assign to selected', clear: 'Clear',
    pattern: 'When the merchant contains', rule_save: 'Save rule and assign', rule_help: 'Future merchants matching this get the category automatically.',
    pattern_err: 'Enter some text to match.', assigned: '{m} assigned to {c}.', assigned_n: '{n} merchants assigned to {c}.', rule_saved: 'Rule saved. {m} assigned to {c}.',
    fail: 'Couldn’t save. Try again.' },
  ar: { title: 'المراجعة', sub: 'رتّب كل تاجر مرة واحدة. تتبعه رسومه السابقة والمقبلة.', empty: 'لا شيء متبقٍ', empty_b: 'لكل تاجر تصنيف.',
    charges: '{n} رسوم', charge1: 'رسم واحد', last_seen: 'آخر ظهور {d}', example: 'رسالة نموذجية', assign: 'تعيين', make_rule: 'إنشاء قاعدة',
    pick: 'اختر تصنيفًا', choose: 'اختر…', sel_all: 'تحديد الكل', n_sel: '{n} محدد', assign_sel: 'تعيين للمحدد', clear: 'مسح',
    pattern: 'عندما يحتوي التاجر على', rule_save: 'حفظ القاعدة والتعيين', rule_help: 'التجار المطابقون مستقبلًا يحصلون على التصنيف تلقائيًا.',
    pattern_err: 'اكتب نصًا للمطابقة.', assigned: 'تم تعيين {m} إلى {c}.', assigned_n: 'تم تعيين {n} تجار إلى {c}.', rule_saved: 'تم حفظ القاعدة. تم تعيين {m} إلى {c}.',
    fail: 'تعذّر الحفظ. حاول مرة أخرى.' },
};
const tr = (k, v) => t(T, k, v);

export async function render(container) {
  const head = h('div', { class: 'page-h' }, h('h1', { text: tr('title') }));
  const body = h('div');
  container.replaceChildren(head, body);
  stateLoading(body, { rows: 3 });
  let items;
  try {
    await load();
    const { data, error } = await db.from('v_review').select('*');
    if (error) throw error;
    items = data;
  } catch { return stateError(body, { onRetry: () => render(container) }); }

  const sel = new Set(), pick = new Map(), open = new Set();
  let bulkPick = '', busy = false;

  const catSelect = (value, onPick) => {
    const cb = combobox({ label: tr('pick'), placeholder: tr('choose'), value: value || null,
      options: pickable(userCategories(), value).map(c => ({ value: c.id, label: c.name, labelAr: c.name_ar || c.name, icon: c.icon, color: c.color, colorHex: c.color_hex })),
      onChange: v => { cb.trigger.removeAttribute('aria-invalid'); onPick(v); } });
    return { wrap: h('div', { class: 'pickwrap' }, cb), cb };
  };
  // Writes. Each reloads the list on success; the row vanishes with a toast, no undo.
  const done = async msg => { dataChanged(); toast(msg); items = (await db.from('v_review').select('*')).data ?? []; sel.clear(); draw(); };
  const guard = async fn => {
    if (busy) return; busy = true;
    try { await fn(); } catch { toast(tr('fail')); } finally { busy = false; }
  };
  const assign = (ids, cat) => guard(async () => {
    const { error } = await db.from('merchants').update({ category_id: cat }).in('id', ids);
    if (error) throw error;
    const c = name(category(cat), lang());
    await done(ids.length === 1 ? tr('assigned', { m: ids[0], c }) : tr('assigned_n', { n: ids.length, c }));
  });
  const saveRule = (id, pattern, cat) => guard(async () => {
    const r = await db.from('rules').insert({ priority: 100, pattern, category_id: cat });
    if (r.error) throw r.error;
    const u = await db.from('merchants').update({ category_id: cat }).eq('id', id);
    if (u.error) throw u.error;
    await done(tr('rule_saved', { m: id, c: name(category(cat), lang()) }));
  });
  const need = cb => { cb.trigger.setAttribute('aria-invalid', 'true'); cb.trigger.focus(); };

  function card(r, i) {
    const cur = pick.get(r.merchant_id) || '';
    const main = catSelect(cur, v => pick.set(r.merchant_id, v));
    const go = h('button', { class: 'btn btn-primary', type: 'button', text: tr('assign'), on: { click: () => main.cb.value ? assign([r.merchant_id], main.cb.value) : need(main.cb) } });
    const ruleBtn = h('button', { class: 'btn btn-secondary', type: 'button', 'aria-expanded': open.has(r.merchant_id), text: tr('make_rule'),
      on: { click: () => { open.has(r.merchant_id) ? open.delete(r.merchant_id) : open.add(r.merchant_id); draw(); } } });
    return h('article', { class: 'card rv', 'aria-labelledby': `rv${i}` },
      h('div', { class: 'head' },
        h('label', { class: 'rv-check' }, h('input', { type: 'checkbox', 'aria-label': r.merchant_id, checked: sel.has(r.merchant_id),
          on: { change: e => { e.target.checked ? sel.add(r.merchant_id) : sel.delete(r.merchant_id); draw(`rvc${i}`); } }, id: `rvc${i}` })),
        h('div', {}, h('h3', { id: `rv${i}`, class: 'merch', dir: 'auto' }, merchantName(r.merchant_id),
            merchantName(r.merchant_id) !== r.merchant_id && h('span', { class: 'muted', dir: 'ltr', text: ` ${r.merchant_id}` })),
          h('p', { class: 'stats' }, h('span', { text: r.tx_count === 1 ? tr('charge1') : tr('charges', { n: r.tx_count }) }),
            h('span', {}, bidi(money(Number(r.total_egp), 'EGP', lang()))), h('span', { text: tr('last_seen', { d: date(r.last_seen, lang()) }) })))),
      r.example_sms && h('details', {}, h('summary', { text: tr('example') }), h('p', { text: r.example_sms })),
      h('div', { class: 'acts' }, main.wrap, go, ruleBtn),
      open.has(r.merchant_id) && rule(r, i));
  }

  function rule(r, i) {
    const pat = h('input', { id: `rp${i}`, class: 'input', dir: 'ltr', value: r.merchant_id });
    const err = h('span', { class: 'err', hidden: true }, ico('warn'), h('span', { text: tr('pattern_err') }));
    let rc = '';
    const cat = catSelect('', v => { rc = v; });
    pat.addEventListener('input', () => { pat.removeAttribute('aria-invalid'); err.hidden = true; });
    const save = h('button', { class: 'btn btn-primary', type: 'button', text: tr('rule_save'), on: { click: () => {
      const p = pat.value.trim();
      if (!p) { pat.setAttribute('aria-invalid', 'true'); err.hidden = false; return pat.focus(); }
      if (!rc) return need(cat.cb);
      saveRule(r.merchant_id, p, rc);
    } } });
    return h('div', { class: 'rule' },
      h('div', { class: 'field' }, h('label', { for: `rp${i}`, text: tr('pattern') }), pat, h('span', { class: 'help', text: tr('rule_help') }), err),
      h('div', { class: 'acts' }, cat.wrap, save));
  }

  function bulkBar() {
    const c = catSelect(bulkPick, v => { bulkPick = v; });
    const n = tr('n_sel', { n: sel.size });
    return h('div', { class: 'bulk', role: 'region', 'aria-label': n }, h('strong', { text: n }), c.wrap,
      h('button', { class: 'btn btn-primary', type: 'button', text: tr('assign_sel'),
        on: { click: () => c.cb.value ? assign([...sel], c.cb.value) : need(c.cb) } }),
      h('button', { class: 'btn btn-ghost', type: 'button', text: tr('clear'), on: { click: () => { sel.clear(); draw(); } } }));
  }

  // keepFocus: id of the element to refocus after a rebuild.
  function draw(keepFocus) {
    if (!items.length) return stateEmpty(body, { title: tr('empty'), body: tr('empty_b'), icon: 'check' });
    const all = h('input', { type: 'checkbox', checked: sel.size === items.length, id: 'rv-all',
      on: { change: e => { items.forEach(r => (e.target.checked ? sel.add(r.merchant_id) : sel.delete(r.merchant_id))); draw('rv-all'); } } });
    body.replaceChildren(h('p', { class: 'muted rv-sub', text: tr('sub') }),
      h('div', { class: 'row rv-all' }, h('label', { class: 'rv-check' }, all, h('span', { text: tr('sel_all') }))),
      sel.size ? bulkBar() : null, h('div', { class: 'stack' }, ...items.map(card)));
    if (keepFocus) body.querySelector(`#${keepFocus}`)?.focus();
  }
  draw();
}

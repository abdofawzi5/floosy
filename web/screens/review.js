// Review: sort uncategorised merchants (v_review) one compact row at a time, in bulk, or by making a rule.
import { h, ico, kids } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, date } from '../format.js';
import { chargesButton, bidi, stateLoading, stateEmpty, stateError, toast, dataChanged, disclosure, card, field, pageHeader } from '../ui.js';
import { combobox } from '../combobox.js';
import { rulePattern, matches, drafts, draftFor } from './review-groups.js';
import { load, category, name, pickable, userCategories, merchantName, merchants } from '../data.js';
import { open as openCharges } from '../dialogs/subscription-charges.js';
import { suggest } from './review-suggest-calc.js';
import { loadMissing, missingCards, askFrom } from './review-missing.js';

const T = {
  en: { title: 'Review', sub: 'Sort each merchant once. Its past and future charges follow.', empty: 'Nothing is missing', empty_b: 'Everything has a category, a website, a price and a billing cycle.',
    chg_x: 'Show charges of {n}', charges: '{n} charges', charge1: '1 charge', last_seen: 'last on {d}', example: 'Example message', assign: 'Assign', make_rule: 'Make a rule', details: 'Details',
    cat_for: 'Category for {m}', choose: 'Choose…', pick_first: 'Choose a category first.', sel_all: 'Select all', n_sel: '{n} selected', clear: 'Clear',
    pattern: 'When the merchant contains', rule_save: 'Save rule and assign', rule_help: 'Future merchants matching this get the category automatically.',
    pattern_err: 'Enter some text to match.', assigned: '{m} assigned to {c}.', assigned_n: '{n} merchants assigned to {c}.', rule_saved: 'Rule saved. {m} assigned to {c}.',
    fail: 'Couldn’t save. Try again.', rule_saved_n: 'Rule saved. {n} merchants assigned to {c}.', rule_partial: 'Rule saved, but the merchant was not assigned. Press Assign again.',
    m1: '1 merchant', mn: '{n} merchants', asg_n: 'Assign {n} merchants',
    also: 'Also matches {k} other merchants: {list}. They get the category too.',
    bad_pat: 'That pattern is not valid.', no_match: 'Does not match this merchant. Change the pattern.', and_more: '{list} and {n} more',
    other1: '1 other merchant matched the rule too.', other_n: '{n} other merchants matched the rule too.',
    saved_help: 'The rule is saved. Press the button again to assign.',
    ask: 'Ask one by one', q_cat: 'What category is {m}?', hint_cat: '{c}, {d}', use_cat: 'Use {c}', of: '{i} of {n}', suggested: 'Suggested: like {m}', cat_for_sug: 'Category for {m}, suggested {c}' },
  ar: { title: 'المراجعة', chg_x: 'عرض خصومات {n}', sub: 'رتّب كل تاجر مرة واحدة. تتبعه رسومه السابقة والمقبلة.', empty: 'لا شيء ناقص', empty_b: 'لكل شيء تصنيف وموقع وسعر ودورة فوترة.',
    charges: '{n} رسوم', charge1: 'رسم واحد', last_seen: 'آخر مرة {d}', example: 'رسالة نموذجية', assign: 'تعيين', make_rule: 'إنشاء قاعدة', details: 'التفاصيل',
    cat_for: 'تصنيف {m}', choose: 'اختر…', pick_first: 'اختر تصنيفًا أولًا.', sel_all: 'تحديد الكل', n_sel: '{n} محدد', clear: 'مسح',
    pattern: 'عندما يحتوي التاجر على', rule_save: 'حفظ القاعدة والتعيين', rule_help: 'التجار المطابقون مستقبلًا يحصلون على التصنيف تلقائيًا.',
    pattern_err: 'اكتب نصًا للمطابقة.', assigned: 'تم تعيين {m} إلى {c}.', assigned_n: 'تم تعيين {n} تجار إلى {c}.', rule_saved: 'تم حفظ القاعدة. تم تعيين {m} إلى {c}.',
    fail: 'تعذّر الحفظ. حاول مرة أخرى.', rule_saved_n: 'تم حفظ القاعدة. تم تعيين {n} إلى {c}.', rule_partial: 'تم حفظ القاعدة لكن لم يُعيَّن التاجر. اضغط تعيين مرة أخرى.',
    m_one: 'تاجر واحد', m_two: 'تاجران', m_few: '{n} تجار', m_many: '{n} تاجرًا', a_one: 'تعيين التاجر', a_two: 'تعيين التاجرين', a_few: 'تعيين {n} تجار', a_many: 'تعيين {n} تاجرًا',
    also: 'تطابق أيضًا {k} من التجار الآخرين: {list}. سيحصلون على التصنيف أيضًا.',
    bad_pat: 'النمط غير صالح.', no_match: 'لا يطابق هذا التاجر. غيّر النمط.', and_more: '{list} و{n} آخرين',
    other1: 'طابق تاجر آخر القاعدة أيضًا.', other_n: 'طابق {n} من التجار الآخرين القاعدة أيضًا.',
    saved_help: 'تم حفظ القاعدة. اضغط الزر مرة أخرى للتعيين.',
    ask: 'اسألني واحدًا واحدًا', q_cat: 'ما تصنيف {m}؟', hint_cat: '{c}، {d}', use_cat: 'استخدم {c}', of: '{i} من {n}', suggested: 'مقترح: مثل {m}', cat_for_sug: 'تصنيف {m}، المقترح {c}' },
};
const tr = (k, v) => t(T, k, v);
// Merchant count and bulk Assign label, with Arabic plural forms.
const plural = n => (lang() === 'ar' ? new Intl.PluralRules('ar').select(n) : n === 1 ? 'one' : 'other');
const cat4 = n => ({ one: 'one', two: 'two', few: 'few' })[plural(n)] || 'many';
const mCount = n => (lang() === 'ar' ? tr(`m_${cat4(n)}`, { n }) : n === 1 ? tr('m1') : tr('mn', { n }));
const asgLabel = n => (lang() === 'ar' ? tr(`a_${cat4(n)}`, { n }) : tr('asg_n', { n }));

export async function render(container) {
  const body = h('div');
  container.replaceChildren(pageHeader({ title: tr('title') }), body);
  stateLoading(body, { rows: 3 });
  let items, others;
  try {
    await load();
    const m = await loadMissing();
    items = m.review; others = m.groups;
  } catch { return stateError(body, { onRetry: () => render(container) }); }

  const sel = new Set(), pick = new Map(), open = new Set();
  let bulkPick = '', busy = false, triggers = [];
  // Rebuilt on each draw: a new merchant list or category change is picked up.
  let suggestions = new Map();

  const catSelect = (label, value, onPick) => {
    const cb = combobox({ label, placeholder: tr('choose'), value: value || null, searchMin: 0,
      options: pickable(userCategories(), value).map(c => ({ value: c.id, label: c.name, labelAr: c.name_ar || c.name, icon: c.icon, color: c.color, colorHex: c.color_hex })),
      onChange: v => { cb.trigger.removeAttribute('aria-invalid'); onPick(v); } });
    return cb;
  };
  // Each write reloads the list on success; the row vanishes, a toast confirms, no undo (owner decision).
  // nextIdx: row whose picker gets focus after the rebuild.
  const done = async (msg, nextIdx) => {
    dataChanged(); toast(msg);
    const r = await db.from('v_review').select('*'); if (r.error) throw r.error;
    items = r.data; sel.clear(); draw();
    triggers[Math.min(nextIdx, triggers.length - 1)]?.focus();
  };
  const guard = async fn => {
    if (busy) return; busy = true;
    try { await fn(); } catch { toast(tr('fail')); } finally { busy = false; }
  };
  // rule = {pattern, st, key}: insert that rule first, then assign. st.saved marks it so a retry does not insert twice.
  const assign = (ids, cat, rule) => guard(async () => {
    const first = Math.min(...ids.map(id => items.findIndex(r => r.merchant_id === id)));
    if (rule) {
      const r = await db.from('rules').insert({ priority: 100, pattern: rule.pattern, category_id: cat });
      if (r.error) throw r.error;
      rule.st.saved = true;
    }
    const { error } = await db.from('merchants').update({ category_id: cat }).in('id', ids);
    if (error) { if (!rule) throw error; toast(tr('rule_partial')); return draw(); }
    const c = name(category(cat), lang());
    const more = rule ? items.filter(r => !ids.includes(r.merchant_id) && matches(rule.pattern, r.merchant_id)).length : 0;
    if (rule) drafts.delete(rule.key);
    await done((rule ? (ids.length === 1 ? tr('rule_saved', { m: ids[0], c }) : tr('rule_saved_n', { n: ids.length, c }))
      : ids.length === 1 ? tr('assigned', { m: ids[0], c }) : tr('assigned_n', { n: ids.length, c })) + (more ? ` ${more === 1 ? tr('other1') : tr('other_n', { n: more })}` : ''), first);
  });
  const need = (cb, warn) => { cb.trigger.setAttribute('aria-invalid', 'true'); if (warn) warn.hidden = false; cb.trigger.focus(); };

  // Inside Details: pattern field, live "also matches" note, save button. cb = the row's picker.
  function rulePanel(r, i, cb, warn) {
    const key = `m:${r.merchant_id}`, st = draftFor(key, r.merchant_id);
    const pat = h('input', { id: `rvp${i}`, class: 'input', dir: 'ltr', maxlength: 80, value: st.pat, disabled: st.saved });
    const f = field(`rvp${i}`, tr('pattern'), pat, { help: st.saved ? tr('saved_help') : tr('rule_help') });
    const status = h('p', { class: 'help', 'aria-live': 'polite' });
    const live = () => {
      status.replaceChildren();
      const rp = rulePattern({ members: [r] }, st.pat);
      if (st.saved || !rp.valid) return;
      const other = items.map(x => x.merchant_id).filter(id => id !== r.merchant_id && matches(rp.pattern, id));
      if (other.length) status.append(h('span', { class: 'row' }, ico('info'),
        h('span', { text: tr('also', { k: other.length, list: other.length > 3 ? tr('and_more', { list: other.slice(0, 3).join(', '), n: other.length - 3 }) : other.join(', ') }) })));
    };
    pat.addEventListener('input', () => { st.pat = pat.value; f.show(''); live(); });
    live();
    const save = h('button', { class: 'btn btn-primary', type: 'button', text: tr('rule_save'), on: { click: () => {
      if (!cb.value) return need(cb, warn);
      if (st.saved) return assign([r.merchant_id], cb.value);
      const rp = rulePattern({ members: [r] }, st.pat);
      const err = !rp.pattern ? tr('pattern_err') : !rp.valid ? tr('bad_pat') : !rp.matchesAll ? tr('no_match') : '';
      if (err) { f.show(err); return pat.focus(); }
      assign([r.merchant_id], cb.value, { pattern: rp.pattern, st, key });
    } } });
    return [h('p', { class: 'rv-ruleh', text: tr('make_rule') }), f.node, status, h('div', {}, save)];
  }

  // Optional one-by-one walk over a snapshot of the list. Same write as the inline Assign (no rule).
  function walk(snap, k) {
    const r = snap[k], id = r.merchant_id, sg = suggestions.get(id);
    const options = pickable(userCategories(), null).map(c => ({ value: c.id, label: c.name, labelAr: c.name_ar || c.name, icon: c.icon, color: c.color, colorHex: c.color_hex }));
    const cn = sg && name(category(sg.category_id), lang());
    return { question: tr('q_cat', { m: merchantName(id) }), control: 'category', label: tr('cat_for', { m: merchantName(id) }), options, saveLabel: tr('assign'),
      hint: tr('hint_cat', { c: r.tx_count === 1 ? tr('charge1') : tr('charges', { n: r.tx_count }), d: tr('last_seen', { d: date(r.last_seen, lang()) }) }),
      progress: snap.length > 1 ? tr('of', { i: k + 1, n: snap.length }) : '',
      suggest: sg && { line: tr('suggested', { m: merchantName(sg.likeId) }), use: tr('use_cat', { c: cn }), value: sg.category_id },
      validate: v => (v ? '' : tr('pick_first')), onSkip: () => {},
      onSave: async v => { const { error } = await db.from('merchants').update({ category_id: v }).eq('id', id); if (error) return { error };
        dataChanged(); toast(tr('assigned', { m: id, c: name(category(v), lang()) })); },
      next: () => (k + 1 < snap.length ? walk(snap, k + 1) : null) };
  }

  function row(r, i) {
    const id = r.merchant_id, nm = merchantName(id);
    const sg = suggestions.get(id), shown = sg && (pick.get(id) ?? sg.category_id) === sg.category_id;
    const sgLine = shown && h('p', { class: 'rv-sug small muted', 'data-sug': '' }, ico('sparkle'),
      ...tr('suggested', { m: '\u0000' }).split('\u0000').flatMap((p, k) => (k ? [h('bdi', { text: merchantName(sg.likeId) }), p] : [p])));
    const warn = h('p', { class: 'rv-warn small', role: 'alert', hidden: true }, ico('warn'), h('span', { text: tr('pick_first') }));
    const label = shown ? tr('cat_for_sug', { m: nm, c: name(category(sg.category_id), lang()) }) : tr('cat_for', { m: nm });
    const cb = catSelect(label, shown ? sg.category_id : pick.get(id), v => { pick.set(id, v); warn.hidden = true; if (v !== sg?.category_id) sgLine?.remove(); });
    triggers[i] = cb.trigger;
    const panel = h('div', { class: 'rv-panel' },
      r.example_sms && h('div', {}, h('p', { class: 'rv-ruleh', text: tr('example') }), h('p', { class: 'rv-sms small', dir: 'ltr', text: r.example_sms })),
      ...rulePanel(r, i, cb, warn));
    const more = h('button', { class: 'btn icon rv-more', type: 'button', 'aria-label': `${tr('details')}: ${nm}` }, ico('chev', 'chev'));
    disclosure(more, panel, { open: open.has(id), onToggle: o => (o ? open.add(id) : open.delete(id)) });
    return h('li', { class: 'rv-row' },
      h('label', { class: 'rv-cb' }, h('input', { type: 'checkbox', 'aria-label': nm, checked: sel.has(id), id: `rvc${i}`,
        on: { change: e => { e.target.checked ? sel.add(id) : sel.delete(id); draw(`rvc${i}`); } } })),
      h('div', { class: 'rv-main' },
        h('h2', { class: 'rv-name', dir: 'auto' }, nm, nm !== id && h('span', { class: 'muted', dir: 'ltr', text: ` ${id}` })),
        h('p', { class: 'small muted' }, r.tx_count === 1 ? tr('charge1') : tr('charges', { n: r.tx_count }), ' · ',
          bidi(money(Number(r.total_egp), 'EGP', lang())), ' · ', tr('last_seen', { d: date(r.last_seen, lang()) })), sgLine),
      h('div', { class: 'rv-pick' }, cb),
      h('div', { class: 'rv-acts row' },
        h('button', { class: 'btn btn-primary rv-go', type: 'button', text: tr('assign'), on: { click: () => (cb.value ? assign([id], cb.value) : need(cb, warn)) } }),
        chargesButton({ label: tr('chg_x', { n: nm }), onClick: () => openCharges({ merchantId: id, name: nm }) })),
      more, warn, panel);
  }

  function bulkBar() {
    const n = tr('n_sel', { n: sel.size });
    const cb = catSelect(tr('cat_for', { m: n }), bulkPick, v => { bulkPick = v; });
    return h('div', { class: 'bulk', role: 'region', 'aria-label': n }, h('strong', { text: n }), h('div', { class: 'rv-bulkpick' }, cb),
      h('button', { class: 'btn btn-primary', type: 'button', text: asgLabel(sel.size), on: { click: () => (cb.value ? assign([...sel], cb.value) : need(cb)) } }),
      h('button', { class: 'btn btn-ghost', type: 'button', text: tr('clear'), on: { click: () => { sel.clear(); draw(); } } }));
  }

  // keepFocus: id of the element to refocus after a rebuild.
  function draw(keepFocus) {
    if (!items.length && !others.some(g => g.case !== 'A')) return stateEmpty(body, { title: tr('empty'), body: tr('empty_b'), icon: 'check' });
    triggers = [];
    suggestions = suggest(items.map(r => r.merchant_id), merchants(), (userCategories()));
    const extra = missingCards(others);
    if (!items.length) return body.replaceChildren(h('div', { class: 'stack' }, ...extra));
    const all = h('input', { type: 'checkbox', checked: sel.size === items.length, id: 'rv-all',
      on: { change: e => { items.forEach(r => (e.target.checked ? sel.add(r.merchant_id) : sel.delete(r.merchant_id))); draw('rv-all'); } } });
    const list = card({}, h('div', { class: 'rv-head small' }, h('label', { class: 'rv-all' }, all, tr('sel_all')), h('span', { class: 'muted', text: mCount(items.length) }),
      h('button', { class: 'btn btn-ghost', type: 'button', 'data-case': 'A', text: tr('ask'), on: { click: () => askFrom(walk([...items], 0), 'A') } })),
      h('ul', { class: 'list' }, ...items.map(row)));
    list.classList.add('rv-list');
    body.replaceChildren(...kids(h('p', { class: 'muted rv-sub', text: tr('sub') }), sel.size && bulkBar(), list, ...extra));
    if (keepFocus) body.querySelector(`#${keepFocus}`)?.focus();
  }
  draw();
}

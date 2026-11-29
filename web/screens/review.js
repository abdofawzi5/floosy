// Review: sort uncategorised merchants (v_review) one by one, in bulk, or by making a rule.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, date } from '../format.js';
import { bidi, stateLoading, stateEmpty, stateError, toast, dataChanged, disclosure } from '../ui.js';
import { combobox } from '../combobox.js';
import { groupMerchants, rulePattern, matches } from './review-groups.js';
import { load, category, name, pickable, userCategories, merchantName } from '../data.js';

const T = {
  en: { title: 'Review', sub: 'Sort each merchant once. Its past and future charges follow.', empty: 'All caught up', empty_b: 'Every merchant has a category.',
    charges: '{n} charges', charge1: '1 charge', last_seen: 'last seen {d}', example: 'Example message', assign: 'Assign', make_rule: 'Make a rule',
    pick: 'Choose a category', choose: 'Choose…', sel_all: 'Select all', n_sel: '{n} selected', assign_sel: 'Assign to selected', clear: 'Clear',
    pattern: 'When the merchant contains', rule_save: 'Save rule and assign', rule_help: 'Future merchants matching this get the category automatically.',
    pattern_err: 'Enter some text to match.', assigned: '{m} assigned to {c}.', assigned_n: '{n} merchants assigned to {c}.', rule_saved: 'Rule saved. {m} assigned to {c}.',
    fail: 'Couldn’t save. Try again.', rule_saved_n: 'Rule saved. {n} merchants assigned to {c}.', rule_partial: 'Rule saved, but the merchants were not assigned. Press Assign again.',
    m1: '1 merchant', mn: '{n} merchants', asg_n: 'Assign {n} merchants', show: 'Show merchants', hide: 'Hide merchants', also_rule: 'Also make a rule',
    match_all: 'Matches all {n} merchants here.', match_some: 'Matches {k} of {n} merchants here.', also: 'Also matches {k} other merchants not in this group: {list}. They get the category too.',
    bad_pat: 'That pattern is not valid.', no_match: 'Does not match: {list}. Assign those first, or change the pattern.', and_more: '{list} and {n} more',
    other1: '1 other merchant matched the rule too.', other_n: '{n} other merchants matched the rule too.',
    saved_chip: 'Rule saved', saved_help: 'The rule is saved. Assign again to finish the group.' },
  ar: { title: 'المراجعة', sub: 'رتّب كل تاجر مرة واحدة. تتبعه رسومه السابقة والمقبلة.', empty: 'لا شيء متبقٍ', empty_b: 'لكل تاجر تصنيف.',
    charges: '{n} رسوم', charge1: 'رسم واحد', last_seen: 'آخر ظهور {d}', example: 'رسالة نموذجية', assign: 'تعيين', make_rule: 'إنشاء قاعدة',
    pick: 'اختر تصنيفًا', choose: 'اختر…', sel_all: 'تحديد الكل', n_sel: '{n} محدد', assign_sel: 'تعيين للمحدد', clear: 'مسح',
    pattern: 'عندما يحتوي التاجر على', rule_save: 'حفظ القاعدة والتعيين', rule_help: 'التجار المطابقون مستقبلًا يحصلون على التصنيف تلقائيًا.',
    pattern_err: 'اكتب نصًا للمطابقة.', assigned: 'تم تعيين {m} إلى {c}.', assigned_n: 'تم تعيين {n} تجار إلى {c}.', rule_saved: 'تم حفظ القاعدة. تم تعيين {m} إلى {c}.',
    fail: 'تعذّر الحفظ. حاول مرة أخرى.', rule_saved_n: 'تم حفظ القاعدة. تم تعيين {n} إلى {c}.', rule_partial: 'تم حفظ القاعدة لكن لم يُعيَّن التجار. اضغط تعيين مرة أخرى.',
    m_one: 'تاجر واحد', m_two: 'تاجران', m_few: '{n} تجار', m_many: '{n} تاجرًا', a_one: 'تعيين التاجر', a_two: 'تعيين التاجرين', a_few: 'تعيين {n} تجار', a_many: 'تعيين {n} تاجرًا',
    show: 'عرض التجار', hide: 'إخفاء التجار', also_rule: 'أنشئ قاعدة أيضًا',
    match_all: 'تطابق كل التجار هنا ({n}).', match_some: 'تطابق {k} من {n} تجار هنا.', also: 'تطابق أيضًا {k} من التجار خارج هذه المجموعة: {list}. سيحصلون على التصنيف أيضًا.',
    bad_pat: 'النمط غير صالح.', no_match: 'لا تطابق: {list}. عيّنها أولًا أو غيّر النمط.', and_more: '{list} و{n} آخرين',
    other1: 'طابق تاجر آخر القاعدة أيضًا.', other_n: 'طابق {n} من التجار الآخرين القاعدة أيضًا.',
    saved_chip: 'تم حفظ القاعدة', saved_help: 'تم حفظ القاعدة. اضغط تعيين مرة أخرى لإكمال المجموعة.' },
};
const tr = (k, v) => t(T, k, v);
// Merchant count and group Assign label, with Arabic plural forms.
const plural = n => (lang() === 'ar' ? new Intl.PluralRules('ar').select(n) : n === 1 ? 'one' : 'other');
const cat4 = n => ({ one: 'one', two: 'two', few: 'few' })[plural(n)] || 'many';
const mCount = n => (lang() === 'ar' ? tr(`m_${cat4(n)}`, { n }) : n === 1 ? tr('m1') : tr('mn', { n }));
const asgLabel = n => (lang() === 'ar' ? tr(`a_${cat4(n)}`, { n }) : tr('asg_n', { n }));
const list3 = ids => (ids.length > 3 ? tr('and_more', { list: ids.slice(0, 3).join(', '), n: ids.length - 3 }) : ids.join(', '));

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

  const sel = new Set(), pick = new Map(), open = new Set(), gst = new Map(); // gst: per-group {open, pat, on, saved}
  let bulkPick = '', busy = false, idx = new Map();

  const catSelect = (value, onPick) => {
    const cb = combobox({ label: tr('pick'), placeholder: tr('choose'), value: value || null,
      options: pickable(userCategories(), value).map(c => ({ value: c.id, label: c.name, labelAr: c.name_ar || c.name, icon: c.icon, color: c.color, colorHex: c.color_hex })),
      onChange: v => { cb.trigger.removeAttribute('aria-invalid'); onPick(v); } });
    return { wrap: h('div', { class: 'pickwrap' }, cb), cb };
  };
  // Writes. Each reloads the list on success; the row vanishes with a toast, no undo.
  const done = async msg => { dataChanged(); toast(msg); const r = await db.from('v_review').select('*'); if (r.error) throw r.error; items = r.data; sel.clear(); draw(); };
  const guard = async fn => {
    if (busy) return; busy = true;
    try { await fn(); } catch { toast(tr('fail')); } finally { busy = false; }
  };
  // rule = {pattern, st, key}: insert that rule first, then assign. st.saved marks it so a retry does not insert twice.
  const assign = (ids, cat, rule) => guard(async () => {
    if (rule) {
      const r = await db.from('rules').insert({ priority: 100, pattern: rule.pattern, category_id: cat });
      if (r.error) throw r.error;
      if (rule.st) rule.st.saved = true;
    }
    const { error } = await db.from('merchants').update({ category_id: cat }).in('id', ids);
    if (error) { if (!rule) throw error; toast(tr('rule_partial')); return draw(); }
    const c = name(category(cat), lang());
    const more = rule ? items.filter(r => !ids.includes(r.merchant_id) && matches(rule.pattern, r.merchant_id)).length : 0;
    if (rule) gst.delete(rule.key);
    await done((rule ? (ids.length === 1 ? tr('rule_saved', { m: ids[0], c }) : tr('rule_saved_n', { n: ids.length, c }))
      : ids.length === 1 ? tr('assigned', { m: ids[0], c }) : tr('assigned_n', { n: ids.length, c })) + (more ? ` ${more === 1 ? tr('other1') : tr('other_n', { n: more })}` : ''));
  });
  const need = cb => { cb.trigger.setAttribute('aria-invalid', 'true'); cb.trigger.focus(); };

  function card(r) {
    const i = idx.get(r), id = r.merchant_id;
    const cur = pick.get(id) || '';
    const main = catSelect(cur, v => pick.set(id, v));
    const go = h('button', { class: 'btn btn-primary', type: 'button', text: tr('assign'), on: { click: () => main.cb.value ? assign([id], main.cb.value) : need(main.cb) } });
    const ruleBtn = h('button', { class: 'btn btn-secondary', type: 'button', 'aria-expanded': open.has(id), text: tr('make_rule'),
      on: { click: () => { open.has(id) ? open.delete(id) : open.add(id); draw(); } } });
    return h('article', { class: 'card rv', 'aria-labelledby': `rv${i}` },
      h('div', { class: 'head' },
        h('label', { class: 'rv-check' }, h('input', { type: 'checkbox', 'aria-label': id, checked: sel.has(id),
          on: { change: e => { e.target.checked ? sel.add(id) : sel.delete(id); draw(`rvc${i}`); } }, id: `rvc${i}` })),
        h('div', {}, h('h3', { id: `rv${i}`, class: 'merch', dir: 'auto' }, merchantName(id),
            merchantName(id) !== id && h('span', { class: 'muted', dir: 'ltr', text: ` ${id}` })),
          h('p', { class: 'stats' }, h('span', { text: r.tx_count === 1 ? tr('charge1') : tr('charges', { n: r.tx_count }) }),
            h('span', {}, bidi(money(Number(r.total_egp), 'EGP', lang()))), h('span', { text: tr('last_seen', { d: date(r.last_seen, lang()) }) })))),
      r.example_sms && h('details', {}, h('summary', { text: tr('example') }), h('p', { text: r.example_sms })),
      h('div', { class: 'acts' }, main.wrap, go, ruleBtn),
      open.has(id) && singleRule(r, i));
  }

  // The one rule block, used for a single merchant and for a group. g = {members}; st = {pat, on, saved}.
  // optional: show the "Also make a rule" switch. extra: nodes appended below. read() -> null (no rule),
  // false (invalid, error shown) or the rule {pattern, st, key} for assign().
  function ruleBlock({ g, st, uid, optional, extra = [] }) {
    const ids = g.members.map(m => m.merchant_id);
    const pat = h('input', { id: `${uid}p`, class: 'input', dir: 'ltr', maxlength: 80, value: st.pat, disabled: st.saved || (optional && !st.on) });
    const err = h('span', { class: 'err', role: 'alert', hidden: true }, ico('warn'), h('span'));
    const status = h('p', { class: 'help', 'aria-live': 'polite' });
    const showErr = m => { err.lastChild.textContent = m; err.hidden = false; pat.setAttribute('aria-invalid', 'true'); pat.focus(); return false; };
    const live = () => {
      status.replaceChildren();
      if (!g.members.length || st.saved || (optional && !st.on)) return;
      const rp = rulePattern(g, st.pat);
      if (!rp.valid) return;
      const line = (icon, text) => status.append(h('span', { class: 'row' }, ico(icon), h('span', { text })));
      const k = ids.length;
      if (k > 1) rp.matchesAll ? line('check', tr('match_all', { n: k })) : line('warn', tr('match_some', { k: k - rp.unmatched.length, n: k }));
      const other = items.map(r => r.merchant_id).filter(id => !ids.includes(id) && matches(rp.pattern, id));
      if (other.length) line('info', tr('also', { k: other.length, list: list3(other) }));
    };
    pat.addEventListener('input', () => { st.pat = pat.value; pat.removeAttribute('aria-invalid'); err.hidden = true; live(); });
    const ruleOn = optional && h('input', { type: 'checkbox', checked: st.on && !st.saved, disabled: st.saved, id: `${uid}r`,
      on: { change: e => { st.on = e.target.checked; pat.disabled = !st.on; live(); } } });
    live();
    const read = () => {
      if (st.saved || (optional && !st.on)) return null;
      const rp = rulePattern(g, st.pat);
      if (!rp.pattern) return showErr(tr('pattern_err'));
      if (!rp.valid) return showErr(tr('bad_pat'));
      if (!rp.matchesAll) return showErr(tr('no_match', { list: list3(rp.unmatched) }));
      return { pattern: rp.pattern, st, key: uid };
    };
    const el = h('div', { class: 'rule' },
      optional && h('label', { class: 'rv-check' }, ruleOn, h('span', { text: tr('also_rule') }), st.saved && h('span', { class: 'chip ok', text: tr('saved_chip') })),
      h('div', { class: 'field' }, h('label', { for: `${uid}p`, text: tr('pattern') }), pat,
        h('span', { class: 'help', text: st.saved ? tr('saved_help') : tr('rule_help') }), err), status, ...extra);
    return { el, read };
  }

  const ruleState = (key, pat) => gst.get(key) || gst.set(key, { open: false, pat, on: true, saved: false, cat: '' }).get(key);

  function singleRule(r, i) {
    const key = `m:${r.merchant_id}`, st = ruleState(key, r.merchant_id);
    const cat = catSelect(st.cat, v => { st.cat = v; });
    let rb;
    const save = h('button', { class: 'btn btn-primary', type: 'button', text: tr('rule_save'), on: { click: () => {
      const rule = rb.read();
      if (rule === false) return;
      if (!st.cat) return need(cat.cb);
      assign([r.merchant_id], st.cat, rule || undefined);
    } } });
    rb = ruleBlock({ g: { members: [r] }, st, uid: key, optional: false, extra: [h('div', { class: 'acts' }, cat.wrap, save)] });
    return rb.el;
  }

  function groupCard(g) {
    const st = ruleState(g.key, g.key);
    const ids = g.members.map(m => m.merchant_id), k = ids.length, uid = `g${[...g.key].map(c => c.codePointAt(0)).join('')}`;
    const nSel = ids.filter(id => sel.has(id)).length;
    const check = h('input', { type: 'checkbox', 'aria-label': g.title, checked: nSel === k, id: `${uid}c`,
      on: { change: e => { ids.forEach(id => (e.target.checked ? sel.add(id) : sel.delete(id))); draw(`${uid}c`); } } });
    check.indeterminate = nSel > 0 && nSel < k;
    const members = h('div', { class: 'stack grp-members' }, ...g.members.map(card));
    const sub = `${mCount(k)} · ${g.count === 1 ? tr('charge1') : tr('charges', { n: g.count })}`;
    const label = () => `${tr(st.open ? 'hide' : 'show')}: ${g.title}, ${sub}`;
    const toggle = h('button', { class: 'grp-toggle', type: 'button', id: `${uid}t`, 'aria-label': label() },
      h('span', { class: 'cico' }, ico('list')),
      h('span', { class: 'grow' }, h('strong', { class: 'merch', dir: 'auto', text: g.title }),
        h('span', { class: 'stats' }, h('span', { text: sub }), h('span', {}, bidi(money(g.total, 'EGP', lang()))))), ico('chev', 'chev'));
    disclosure(toggle, members, { open: st.open, onToggle: o => { st.open = o; toggle.setAttribute('aria-label', label()); } });

    const main = catSelect(st.cat, v => { st.cat = v; });
    const rb = ruleBlock({ g, st, uid, optional: true });
    const go = h('button', { class: 'btn btn-primary', type: 'button', text: asgLabel(k), on: { click: () => {
      if (!main.cb.value) return need(main.cb);
      const rule = rb.read();
      if (rule !== false) assign(ids, main.cb.value, rule || undefined);
    } } });
    return h('article', { class: 'card rv grp' },
      h('div', { class: 'head' }, h('label', { class: 'rv-check' }, check), toggle),
      h('div', { class: 'acts' }, main.wrap, go), rb.el, members);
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
    idx = new Map(items.map((r, i) => [r, i]));
    const grouped = groupMerchants(items);
    body.replaceChildren(h('p', { class: 'muted rv-sub', text: tr('sub') }),
      h('div', { class: 'row rv-all' }, h('label', { class: 'rv-check' }, all, h('span', { text: tr('sel_all') }))),
      sel.size ? bulkBar() : null, h('div', { class: 'stack' }, ...grouped.groups.map(groupCard), ...grouped.singles.map(card)));
    if (keepFocus) body.querySelector(`#${keepFocus}`)?.focus();
  }
  draw();
}

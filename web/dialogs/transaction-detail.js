// Detail dialog for one transaction in the shared #dlg. open(id): category, note, set a missing USD rate, tags; manual rows get Edit/Delete.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, rate as fmtRate, date } from '../format.js';
import { bidi, openDialog, toast, dataChanged, tagChip, categoryChip, chip, tagToggles } from '../ui.js';
import { confirmDelete } from './confirm-delete.js';
import { combobox } from '../combobox.js';
import { ratingToggle } from '../rating.js';
import { SPEND_KINDS } from '../rating.js';
import { cairoDay } from '../screens/checkin-calc.js';
import { fmtRange } from '../screens/tag-range-calc.js';
import { cairoToday } from '../format.js';
import { load, category, tag, isOn, pickable, userCategories, merchantName } from '../data.js';

const T = {
  en: { title: 'Transaction', cat: 'Category', auto: 'Automatic', note: 'Note (optional)', save: 'Save', cancel: 'Cancel', close: 'Close',
    saved: 'Saved.', fail: 'Couldn’t save. Nothing was changed. Try again.', load_fail: 'Couldn’t load this transaction.',
    usd: 'USD amount', rate: 'Rate', egp: 'EGP amount', src: 'Rate source', src_api: 'Online rate', src_manual: 'By hand',
    pending_h: 'Waiting for a rate. It is not in your totals yet.', rate_in: 'EGP per 1 USD', preview: 'EGP amount: {a}',
    e_rate: 'Enter a rate above zero.', tags: 'Tags', tags_help: 'Tap a tag to add or remove it.', from_cat: 'From the category', from: 'From category {c}',
    tag_on: '{n} added.', tag_off: '{n} removed.', tag_fail: 'Couldn’t change the tag. Try again.',
    edit: 'Edit', delete: 'Delete', del_q: 'Delete this cash expense?', del_b: 'It will no longer count in your expenses. This can’t be undone.',
    del_yes: 'Delete expense', deleted: 'Deleted. Cash expense {a}.', fail_del: 'Couldn’t delete. Nothing was changed. Try again.',
    worth: 'Worth it?', worth_yes: 'Worth it', worth_no: 'Not worth it', worth_help: 'Only you see this. It never changes totals.', worth_saved: 'Saved', worth_fail: 'Couldn’t save the rating. Try again.',
    sugg: 'This purchase falls within “{n}” ({r}).', add: 'Add “{n}”', outside: 'Outside its dates ({r})' },
  ar: { title: 'المعاملة', cat: 'التصنيف', auto: 'تلقائي', note: 'ملاحظة (اختياري)', save: 'حفظ', cancel: 'إلغاء', close: 'إغلاق',
    saved: 'تم الحفظ.', fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.', load_fail: 'تعذّر تحميل هذه المعاملة.',
    usd: 'المبلغ بالدولار', rate: 'السعر', egp: 'المبلغ بالجنيه', src: 'مصدر السعر', src_api: 'سعر إلكتروني', src_manual: 'يدوي',
    pending_h: 'بانتظار سعر. لم تُحتسب في الإجماليات بعد.', rate_in: 'جنيه لكل 1 دولار', preview: 'المبلغ بالجنيه: {a}',
    e_rate: 'أدخل سعرًا أكبر من صفر.', tags: 'الوسوم', tags_help: 'اضغط على وسم لإضافته أو إزالته.', from_cat: 'من التصنيف', from: 'من تصنيف {c}',
    tag_on: 'تمت إضافة {n}.', tag_off: 'تمت إزالة {n}.', tag_fail: 'تعذّر تغيير الوسم. حاول مرة أخرى.',
    edit: 'تعديل', delete: 'حذف', del_q: 'حذف هذا المصروف النقدي؟', del_b: 'لن يُحسب بعد الآن ضمن مصروفاتك. لا يمكن التراجع عن ذلك.',
    del_yes: 'حذف المصروف', deleted: 'تم الحذف. مصروف نقدي {a}.', fail_del: 'تعذّر الحذف. لم يتغير شيء. حاول مرة أخرى.',
    worth: 'هل تستحق؟', worth_yes: 'تستحق', worth_no: 'لا تستحق', worth_help: 'أنت وحدك ترى هذا. لا يغيّر الإجماليات أبدًا.', worth_saved: 'تم الحفظ', worth_fail: 'تعذّر حفظ التقييم. حاول مرة أخرى.',
    sugg: 'هذه المعاملة تقع ضمن «{n}» ({r}).', add: 'إضافة «{n}»', outside: 'خارج تواريخه ({r})' },
};
const tr = (k, v) => t(T, k, v);
const dlg = () => document.getElementById('dlg');
const banner = msg => h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('p', { class: 'grow', text: msg }));
const tagName = g => (lang() === 'ar' && g.name_ar) || g.name;
const RATE = /^\d+(\.\d{1,6})?$/;

function shell(title, ...body) {
  dlg().replaceChildren(
    h('div', { class: 'dlg-h' }, h('h2', { id: 'dlg-title', text: title }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('close'), on: { click: () => dlg().close() } }, ico('x'))),
    h('div', { class: 'dlg-b' }, ...body));
}

const fetchRow = async id => {
  const { data, error } = await db.from('v_transactions').select('*').eq('id', id).maybeSingle();
  if (error || !data) throw new Error(error?.message || tr('load_fail'));
  return data;
};

export async function open(id) {
  let row;
  let allTags;
  try { ({ tags: allTags } = await load()); row = await fetchRow(id); } catch (e) {
    shell(tr('title'), banner(e.message || tr('load_fail'))); openDialog(dlg()); return;
  }
  const manual = row.source === 'manual', foreign = row.currency !== 'EGP', pending = foreign && row.fx_rate == null;
  const l = lang();
  const fields = [];
  // Date ranges (flag trip_tags): a tag can have several; no flag, no query. A failed read just hides the extras.
  const ranges = new Map();
  if (isOn('trip_tags')) {
    const { data } = await db.from('tag_ranges').select('tag_id,since,until');
    (data || []).forEach(x => ranges.set(x.tag_id, [...(ranges.get(x.tag_id) || []), x]));
  }
  const day = cairoDay(row.occurred_at), today = cairoToday();
  const rng = x => fmtRange(x.since, x.until, l, today);
  const inside = x => x.since <= day && day <= x.until;

  // Category: Automatic = null override. Manual rows have Edit instead.
  let cat = null;
  if (!manual) {
    const cur = row.category_override;
    cat = combobox({ label: tr('cat'), value: cur || '',
      options: [{ value: '', label: tr('auto'), labelAr: tr('auto') },
        ...pickable(userCategories(), cur).map(c => ({ value: c.id, label: c.name, labelAr: c.name_ar || c.name, icon: c.icon, color: c.color, colorHex: c.color_hex }))] });
    fields.push(h('div', { class: 'field' }, cat));
    fields.push(h('div', { class: 'field' }, h('label', { for: 'd-note', text: tr('note') }), null));
  }
  const note = h('textarea', { id: 'd-note', class: 'input', text: row.note ?? '' });
  if (!manual) fields[fields.length - 1].append(note);

  // USD: table, or the one "set rate" field when pending.
  let rateIn = null, rateErr = null, preview = null;
  let usdNode = null;
  if (foreign && !pending) {
    usdNode = h('table', { class: 'tbl' }, h('tbody',
      ...[[tr('usd'), bidi(money(Number(row.amount), row.currency, l))], [tr('rate'), bidi(fmtRate(row.fx_rate))],
        [tr('egp'), bidi(money(Number(row.amount_egp), 'EGP', l))], [tr('src'), tr(row.fx_source === 'manual' ? 'src_manual' : 'src_api')]]
        .map(([k, v]) => h('tr', {}, h('th', { scope: 'row', text: k }), h('td', {}, v)))));
  } else if (pending) {
    rateIn = h('input', { id: 'd-rate', class: 'input', inputmode: 'decimal', autocomplete: 'off', dir: 'ltr', placeholder: '0.00' });
    preview = h('span', { class: 'help', 'aria-live': 'polite' });
    rateErr = h('span', { class: 'err', hidden: true }, ico('warn'), h('span'));
    rateIn.addEventListener('input', () => {
      const v = rateIn.value.trim();
      preview.textContent = RATE.test(v) && Number(v) > 0 ? tr('preview', { a: money(Math.round(Number(row.amount) * Number(v) * 100) / 100, 'EGP', l) }) : '';
    });
    usdNode = h('div', { class: 'stack' }, h('p', { class: 'muted', text: tr('pending_h') }),
      h('div', { class: 'field' }, h('label', { for: 'd-rate', text: tr('rate_in') }), rateIn, preview, rateErr));
  }

  // Tags: toggles save at once; the row is re-read so hand-added and inherited stay right.
  const tagBox = h('div', { class: 'stack' });
  const tagStatus = h('div', { class: 'sr', role: 'status', 'aria-live': 'polite' });
  const paintTags = () => {
    const inh = new Set(row.inherited_tag_ids), hand = new Set(row.tag_ids.filter(x => !inh.has(x)));
    const all = allTags.filter(g => !g.disabled || hand.has(g.id));
    const btns = tagToggles(all, hand, (_, g) => toggle(g, hand.has(g.id)), { label: tr('tags'), chipOpts: g => {
      const rs = ranges.get(g.id);
      return { ranged: !!rs, outside: rs && hand.has(g.id) && !rs.some(inside) ? tr('outside', { r: rs.map(rng).join(', ') }) : '' };
    } });
    const sugg = allTags.map(g => [g, (ranges.get(g.id) || []).find(inside)]).find(([g, x]) => x && !g.disabled && !row.tag_ids.includes(g.id));
    const inhChips = [...inh].map(id => tag(id)).filter(Boolean).map(g => {
      const c = category(row.category_id), cn = c ? (l === 'ar' && c.name_ar) || c.name : '';
      return h('span', { class: 'tgl-i' }, tagChip(g, { inherited: true, fromCategory: cn }), h('span', { class: 'muted', text: ` ${tr('from', { c: cn })}` }));
    });
    tagBox.replaceChildren(h('h3', { text: tr('tags') }), h('p', { class: 'muted', text: tr('tags_help') }),
      sugg && h('div', { class: 'notice info tg-sugg', role: 'status' }, ico('calendar'), h('div', { class: 'grow' }, tr('sugg', { n: tagName(sugg[0]), r: rng(sugg[1]) }),
        h('div', null, h('button', { class: 'btn btn-secondary', type: 'button', text: tr('add', { n: tagName(sugg[0]) }), on: { click: () => toggle(sugg[0], false) } })))),
      btns,
      inhChips.length > 0 && h('div', { class: 'stack' }, h('h3', { text: tr('from_cat') }), h('div', { class: 'chips' }, ...inhChips)));
  };
  async function toggle(g, on) {
    tagBox.querySelectorAll('.tgl').forEach(b => { b.disabled = true; });
    const q = on ? db.from('transaction_tags').delete().eq('transaction_id', id).eq('tag_id', g.id).select('tag_id')
      : db.from('transaction_tags').insert({ transaction_id: id, tag_id: g.id }).select('tag_id');
    const { data, error } = await q;
    if (error || !data?.length) { paintTags(); tagStatus.textContent = tr('tag_fail'); return; }
    try { row = await fetchRow(id); } catch { /* keep the old state */ }
    paintTags();
    tagStatus.textContent = tr(on ? 'tag_off' : 'tag_on', { n: tagName(g) });
    dataChanged();
    tagBox.querySelector(`.tgl[data-t="${g.id}"]`)?.focus();
  }

  const status = h('div');
  const save = h('button', { class: 'btn btn-primary', type: 'submit', text: tr('save') });
  const form = h('form', { class: 'stack', novalidate: true, on: { submit: async e => {
    e.preventDefault();
    const rec = {};
    if (cat) { rec.category_override = cat.value || null; rec.note = note.value.trim() || null; }
    if (rateIn && rateIn.value.trim()) {
      const v = rateIn.value.trim();
      const ok = RATE.test(v) && Number(v) > 0;
      rateErr.hidden = ok; rateErr.lastChild.textContent = ok ? '' : tr('e_rate'); rateIn.setAttribute('aria-invalid', String(!ok));
      if (!ok) { rateIn.focus(); return; }
      rec.fx_rate = Number(v); rec.fx_source = 'manual';
    }
    if (!Object.keys(rec).length) { dlg().close(); return; }
    status.replaceChildren(); save.disabled = true;
    const { data, error } = await db.from('transactions').update(rec).eq('id', id).select('id');
    save.disabled = false;
    if (error || !data?.length) { status.replaceChildren(banner(error?.message || tr('fail'))); return; }
    dlg().close(); toast(tr('saved')); dataChanged();
  } } });

  const name = (row.merchant_id && merchantName(row.merchant_id)) || row.description || '';
  const head = h('div', { class: 'stack' },
    h('p', {}, h('strong', { dir: 'auto', text: name })),
    h('p', { class: 'muted' }, bidi(money(Number(row.amount), row.currency, l)), ` · ${date(row.occurred_at, l, { day: 'numeric', month: 'short', year: 'numeric' })}`),
    manual && h('div', {}, chip.manual()),
    manual && categoryChip(category(row.category_id), l));
  form.append(...fields, usdNode, status,
    h('div', { class: 'dlg-f' },
      manual && h('button', { class: 'btn btn-danger', type: 'button', on: { click: () => askDelete(id, row) } }, ico('trash'), tr('delete')),
      manual && h('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => import('./manual-transaction.js').then(m => m.open({ id })) } }, ico('edit'), tr('edit')),
      h('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => dlg().close() }, text: tr('cancel') }),
      manual ? null : save));
  paintTags();
  // Worth it?: spending rows only, flag worth_it. Saves at once; a failed save puts the old value back.
  const worthBox = isOn('worth_it') && SPEND_KINDS.includes(row.kind) ? h('div', { class: 'stack' }, h('h3', { text: tr('worth') }),
    ratingToggle({ value: row.worth_it, label: tr('worth'), yes: tr('worth_yes'), no: tr('worth_no'), onChange: async v => {
      const { data, error } = await db.from('transactions').update({ worth_it: v }).eq('id', id).select('id');
      if (error || !data?.length) { tagStatus.textContent = tr('worth_fail'); throw new Error('worth_it'); }
      tagStatus.textContent = tr('worth_saved'); dataChanged();
    } }), h('p', { class: 'muted small', text: tr('worth_help') })) : null;
  shell(tr('title'), head, form, tagBox, worthBox, tagStatus);
  openDialog(dlg());
}

function askDelete(id, row) {
  const L = { title: tr('del_q'), body: tr('del_b'), yes: tr('del_yes'), cancel: tr('cancel'), close: tr('close'), fail: tr('fail_del'),
    done: tr('deleted', { a: money(Number(row.amount), row.currency, lang()) }) };
  confirmDelete(id, { L, back: () => open(id), detail: h('p', { class: 'muted' }, bidi(money(Number(row.amount), row.currency, lang())), ` · ${row.description ?? ''}`) });
}

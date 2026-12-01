// The one merge-merchants dialog (design 248 sections 5-6), in the shared #dlg: choose, keep, confirm. The caller does the data work:
// open({ merchants, start, dropped(keep, merge) -> number, merge(keep, merge) -> { data, error } }); merchants are v_merchants rows.
import { h } from '../dom.js';
import { lang, t } from '../i18n.js';
import { money } from '../format.js';
import { openDialog, toast, dialogShell, dialogFooter, field, notice, errorBanner, chipOf, dataChanged } from '../ui.js';
import { combobox } from '../combobox.js';
import { nameOf } from '../screens/merchants-calc.js';

const T = {
  en: { title: 'Merge merchants', intro: 'Move everything from these merchants into one. The others are deleted.', sel: 'Merchants to merge', add: 'Add a merchant',
    keep: 'Keep this merchant', keep_h: 'It keeps its own name, category and logo.', kept: 'Kept', after: 'After the merge: {n}, {tx}, {m}', min: 'Choose at least 2 merchants to merge.',
    limit: 'If the bank later sends a message under an old bank name, that merchant comes back. Merge it again then.', review: 'Review merge', remove: 'Remove {f}',
    c_title: 'Merge {n} into {k}?', c_head: 'This cannot be undone.', c_move: '{tx} move to {k}.', c_del: '{n} will be deleted: {names}.',
    c_links: '{n} will be dropped, because {k} already has one for the same price.', back: 'Back', go: 'Merge and delete {k}', busy: 'Merging…',
    fail: 'Couldn’t merge. Nothing was changed. Try again.', fail_chk: 'Couldn’t check subscription links. Nothing was changed. Try again.', done: 'Merged {n} into {k}. {tx} moved.' },
  ar: { title: 'دمج التجار', intro: 'انقل كل شيء من هؤلاء التجار إلى تاجر واحد. يُحذف الباقون.', sel: 'التجار المراد دمجهم', add: 'أضف تاجرًا',
    keep: 'احتفظ بهذا التاجر', keep_h: 'يحتفظ باسمه وتصنيفه وشعاره.', kept: 'المُبقى', after: 'بعد الدمج: {n}، {tx}، {m}', min: 'اختر تاجرين على الأقل للدمج.',
    limit: 'إذا أرسل البنك لاحقًا رسالة باسم بنك قديم، يعود ذلك التاجر. ادمجه مرة أخرى حينها.', review: 'مراجعة الدمج', remove: 'إزالة {f}',
    c_title: 'دمج {n} في {k}؟', c_head: 'لا يمكن التراجع عن هذا.', c_move: 'تنتقل {tx} إلى {k}.', c_del: 'سيُحذف {n}: {names}.',
    c_links: 'سيُسقط {n}، لأن {k} لديه بالفعل واحد بنفس السعر.', back: 'رجوع', go: 'ادمج واحذف {k}', busy: 'جارٍ الدمج…',
    fail: 'تعذّر الدمج. لم يتغير شيء. حاول مرة أخرى.', fail_chk: 'تعذّر فحص روابط الاشتراكات. لم يتغير شيء. حاول مرة أخرى.', done: 'تم دمج {n} في {k}. تم نقل {tx}.' },
};
const tr = (k, v) => t(T, k, v);
// Counted nouns; Arabic needs its own plural forms.
const F = {
  m: { en: { one: '{n} merchant', other: '{n} merchants' }, ar: { one: 'تاجر واحد', two: 'تاجران', few: '{n} تجار', many: '{n} تاجرًا', other: '{n} تاجر' } },
  tx: { en: { one: '{n} transaction', other: '{n} transactions' }, ar: { one: 'معاملة واحدة', two: 'معاملتان', few: '{n} معاملات', many: '{n} معاملة', other: '{n} معاملة' } },
  ln: { en: { one: '{n} subscription link', other: '{n} subscription links' }, ar: { one: 'رابط اشتراك واحد', two: 'رابطا اشتراك', few: '{n} روابط اشتراك', many: '{n} رابط اشتراك', other: '{n} رابط اشتراك' } },
};
const cnt = (k, n) => { const f = F[k][lang()]; return (f[new Intl.PluralRules(lang()).select(n)] ?? f.other).replace('{n}', n); };
const iso = s => `\u2068${s}\u2069`; // isolate a name so its direction does not leak into the sentence
// Focus the new page heading once the re-route replaces the old one (give up after 3 s).
function focusHeadingAfterRender() {
  const main = document.getElementById('main'); if (!main) return;
  const old = main.querySelector('h1'), end = () => { mo.disconnect(); clearTimeout(tm); };
  const mo = new MutationObserver(() => { const hd = main.querySelector('h1'); if (hd && hd !== old) { hd.tabIndex = -1; hd.focus(); end(); } }), tm = setTimeout(end, 3000);
  mo.observe(main, { childList: true, subtree: true });
}
const dlg = () => document.getElementById('dlg');
const sum = (rows, k) => rows.reduce((a, m) => a + Number(m[k] || 0), 0);

export function open({ merchants, start, dropped, merge }) {
  let ids = [start], keep = start;
  const by = id => merchants.find(m => m.id === id);
  const pick = () => ids.map(by);

  function choose(focus) {
    const rows = pick(), nm = nameOf(by(keep)), ok = ids.length >= 2;
    const chips = h('div', { class: 'chips' }, ...rows.map(m => chipOf('', null, nameOf(m), { onRemove: ids.length > 1 && (() => { ids = ids.filter(i => i !== m.id); if (keep === m.id) keep = ids[0]; choose('add'); }), removeLabel: tr('remove', { f: nameOf(m) }) })));
    const add = combobox({ label: tr('add'), placeholder: tr('add'), searchMin: 7, options: merchants.filter(m => !ids.includes(m.id)).map(m => ({ value: m.id, label: nameOf(m), labelAr: nameOf(m) })),
      onChange: v => { ids.push(v); choose('add'); } });
    const keeper = combobox({ label: tr('keep'), value: keep, searchMin: 7, options: rows.map(m => ({ value: m.id, label: nameOf(m), labelAr: nameOf(m) })), onChange: v => { keep = v; choose('keep'); } });
    const summary = h('div', { class: 'mm-sum card' }, ...rows.map(m => h('div', { class: 'mm-r' }, h('bdi', { text: nameOf(m) }), m.id === keep && h('span', { class: 'chip ok', text: tr('kept') }),
      h('span', { class: 'muted', text: `${cnt('tx', m.tx_count || 0)} · ${money(Number(m.spent_egp), 'EGP', lang())}` }))),
      h('div', { class: 'mm-r mm-total', text: tr('after', { n: nm, tx: cnt('tx', sum(rows, 'tx_count')), m: money(sum(rows, 'spent_egp'), 'EGP', lang()) }) }));
    const next = h('button', { class: 'btn btn-primary', type: 'button', text: tr('review'), 'aria-disabled': String(!ok), on: { click: async () => {
      if (!ok) return;
      status.replaceChildren(); next.setAttribute('aria-disabled', 'true');
      let d; try { d = await dropped(keep, ids.filter(i => i !== keep)); } catch { d = null; }
      if (d == null) { status.replaceChildren(errorBanner(tr('fail_chk'))); next.setAttribute('aria-disabled', 'false'); return; }
      confirm(d);
    } } });
    const status = h('div');
    dialogShell(dlg(), tr('title'), h('p', { text: tr('intro') }),
      field('mm-sel', tr('sel'), chips), add, field('mm-keep', tr('keep'), keeper, { help: tr('keep_h') }), summary, notice({ kind: 'info', body: tr('limit') }),
      !ok && h('p', { class: 'small muted', role: 'status', text: tr('min') }), status, dialogFooter(dlg(), { primary: next }));
    (focus === 'add' ? add : focus === 'keep' ? keeper : null)?.trigger.focus();
  }

  function confirm(links) {
    const dead = pick().filter(m => m.id !== keep), nm = iso(nameOf(by(keep))), tx = sum(pick(), 'tx_count');
    const li = text => h('li', { text });
    const warn = notice({ kind: 'err', title: tr('c_head') });
    warn.querySelector('.grow').append(h('ul', {}, li(tr('c_move', { tx: cnt('tx', tx), k: nm })), li(tr('c_del', { n: cnt('m', dead.length), names: dead.map(m => iso(nameOf(m))).join(', ') })),
      links > 0 && li(tr('c_links', { n: cnt('ln', links), k: nm })), li(tr('limit'))));
    const status = h('div');
    const back = h('button', { class: 'btn btn-secondary', type: 'button', text: tr('back'), on: { click: () => choose() } });
    const go = h('button', { class: 'btn btn-danger', type: 'button', text: tr('go', { k: dead.length }), on: { click: async () => {
      if (go.getAttribute('aria-busy')) return; // exactly one RPC per confirm
      status.replaceChildren(); go.setAttribute('aria-busy', 'true'); go.setAttribute('aria-disabled', 'true'); go.disabled = true; back.disabled = true; go.textContent = tr('busy');
      let r; try { r = await merge(keep, dead.map(m => m.id)); } catch (e) { r = { error: e }; }
      if (r.error) {
        go.removeAttribute('aria-busy'); go.removeAttribute('aria-disabled'); go.disabled = false; back.disabled = false; go.textContent = tr('go', { k: dead.length });
        status.replaceChildren(errorBanner(tr('fail'))); go.focus(); return;
      }
      dlg().close(); focusHeadingAfterRender(); // the row that opened the dialog is gone
      toast(tr('done', { n: cnt('m', dead.length + 1), k: nm, tx: cnt('tx', r.data?.moved_tx ?? tx) })); dataChanged();
    } } });
    dialogShell(dlg(), tr('c_title', { n: cnt('m', dead.length + 1), k: nm }), warn, status, h('div', { class: 'dlg-f' }, back, go));
    back.focus();
  }

  choose();
  openDialog(dlg());
}

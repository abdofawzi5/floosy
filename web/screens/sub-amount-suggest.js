// Review card H "Looks like {app}?": per link, the same-price charges the bank bill could not place. Confirm links them; "Not this" asks what they are.
// Design: docs/design/sub-amount-suggest. Pure matching is in sub-amount-suggest-calc.js.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, monthLabel, cairoMonth } from '../format.js';
import { toast, dataChanged, card, avatar, chargesButton } from '../ui.js';
import { open as openCharges } from '../dialogs/subscription-charges.js';
import { open as ask } from '../dialogs/ask-one.js';
import { open as openLink } from '../dialogs/subscription-link.js';

// Plural keys: EN one/other; AR one/two/few/many/other. A missing AR key falls back to the EN one of the same name.
const T = {
  en: { title: 'Looks like an app you track', sub: 'These charges share one bank bill with other apps. The amount matches exactly one of them.', q: 'Looks like {app}?',
    d_one: '1 charge of {a}, {first}', d_other: '{n} charges of {a}, {first} to {last}',
    show: 'Show charges of {app}', confirm: 'Yes, link', confirm_x: 'Yes, link {n} charges to {app}', not: 'Not this', not_x: 'Not {app}? Choose what these charges are', linking: 'Linking...',
    t_confirm_one: 'Linked 1 charge to {app}.', t_confirm_other: 'Linked {n} charges to {app}.',
    t_new_one: 'Created {app} and linked 1 charge.', t_new_other: 'Created {app} and linked {n} charges.',
    t_norm_one: '1 charge marked as a normal transaction.', t_norm_other: '{n} charges marked as normal transactions.',
    t_err: 'Could not save. Nothing was changed. Try again.', t_half: 'Subscription created, but its charges were not linked. Use "Show charges" and link each one.',
    fq: 'What are these charges?', fq_h: '{n} charges of {a}, not {app}. Pick one answer.', a_new: 'It\'s a new subscription', a_norm: 'Just a normal transaction', a_lbl: 'Answer', cont: 'Continue', cancel: 'Cancel', pick: 'Pick one answer.' },
  ar: { title: 'يبدو كتطبيق تتابعه', sub: 'هذه الخصومات تشترك في فاتورة بنك واحدة مع تطبيقات أخرى. المبلغ يطابق تطبيقًا واحدًا فقط منها.', q: 'هل هذا {app}؟',
    d_one: 'خصم واحد بمبلغ {a}، {first}', d_two: 'خصمان بمبلغ {a}، من {first} إلى {last}', d_few: '{n} خصومات بمبلغ {a}، من {first} إلى {last}',
    d_many: '{n} خصمًا بمبلغ {a}، من {first} إلى {last}', d_other: '{n} خصم بمبلغ {a}، من {first} إلى {last}',
    show: 'عرض خصومات {app}', confirm: 'نعم، اربط', confirm_x: 'نعم، اربط {n} من الخصومات بـ {app}', not: 'ليس هذا', not_x: 'ليس {app}؟ اختر ما هي هذه الخصومات', linking: 'جارٍ الربط...',
    t_confirm_one: 'تم ربط خصم واحد بـ {app}.', t_confirm_two: 'تم ربط خصمين بـ {app}.', t_confirm_few: 'تم ربط {n} خصومات بـ {app}.',
    t_confirm_many: 'تم ربط {n} خصمًا بـ {app}.', t_confirm_other: 'تم ربط {n} خصم بـ {app}.',
    t_new_one: 'تم إنشاء {app} وربط خصم واحد.', t_new_two: 'تم إنشاء {app} وربط خصمين.', t_new_few: 'تم إنشاء {app} وربط {n} خصومات.',
    t_new_many: 'تم إنشاء {app} وربط {n} خصمًا.', t_new_other: 'تم إنشاء {app} وربط {n} خصم.',
    t_norm_one: 'تم اعتبار خصم واحد معاملة عادية.', t_norm_two: 'تم اعتبار خصمين معاملتين عاديتين.', t_norm_few: 'تم اعتبار {n} خصومات معاملات عادية.',
    t_norm_many: 'تم اعتبار {n} خصمًا معاملات عادية.', t_norm_other: 'تم اعتبار {n} خصم معاملات عادية.',
    t_err: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.', t_half: 'تم إنشاء الاشتراك لكن لم تُربط خصوماته. استخدم «عرض الخصومات» واربط كل خصم.',
    fq: 'ما هذه الخصومات؟', fq_h: '{n} من الخصومات بمبلغ {a}، وليست {app}. اختر إجابة واحدة.', a_new: 'هذا اشتراك جديد', a_norm: 'مجرد معاملة عادية', a_lbl: 'الإجابة', cont: 'متابعة', cancel: 'إلغاء', pick: 'اختر إجابة واحدة.' },
};
const tr = (k, v) => t(T, k, v);
// k: key prefix; picks `${k}_${one|two|few|many|other}` for n.
const tp = (k, n, v) => tr(`${k}_${new Intl.PluralRules(lang()).select(n)}`, { n, ...v });
const must = r => { if (r.error) throw r.error; };

// Guarded: only charges still automatic and unlinked are written, so a charge the owner changed meanwhile is kept.
const relink = async (ids, linkId) => must(await db.from('transactions').update({ subscription_link_id: linkId, subscription_link_source: 'manual' })
  .in('id', ids).eq('subscription_link_source', 'auto').is('subscription_link_id', null));

let busy = false;

// After a write the screen reloads and this card is rebuilt (or gone). Wait for that, then focus the Confirm button that took item k's place,
// else the one before it, else the page title. shortcut: polls up to 2s, no render signal exists.
function focusAfter(root, k) {
  let n = 0, gone = 0;
  const tick = setInterval(() => {
    const yes = document.body.querySelectorAll('.sa-yes'), ready = !root.isConnected && (yes.length || ++gone > 10);
    if (ready || ++n > 20) {
      clearInterval(tick);
      const el = ready && (yes[Math.min(k, yes.length - 1)] || document.body.querySelector('h1'));
      if (el) { if (el.tagName === 'H1') el.tabIndex = -1; el.focus(); }
    }
  }, 100);
}

// items: amountSuggestions() result, each with linkCount (how many links its merchant has).
export function suggestCard(items) {
  const root = card({ title: tr('title'), action: h('span', { class: 'chip', text: items.length }) }, h('p', { class: 'small muted', text: tr('sub') }));
  const lock = on => { busy = on; root.querySelectorAll('button').forEach(b => { b.disabled = on; }); };
  const run = async (fn, okMsg, btn, k) => {
    if (busy) return;
    lock(true); btn?.setAttribute('aria-busy', 'true');
    try { await fn(); busy = false; dataChanged(); toast(okMsg); focusAfter(root, k); } catch { toast(tr('t_err')); lock(false); btn?.removeAttribute('aria-busy'); btn?.focus(); }
  };
  root.append(...items.map((s, k) => {
    const { link, txIds, count } = s, app = link.name, a = money(link.amount, link.currency, lang()), id = `sa-q-${k}`;
    const first = monthLabel(cairoMonth(s.first), lang()), last = monthLabel(cairoMonth(s.last), lang());
    const v = { n: count, app, a };
    const confirmBtn = h('button', { class: 'btn btn-primary sa-yes', type: 'button', 'aria-label': tr('confirm_x', v), on: { click: () => run(async () => {
      confirmBtn.lastChild.textContent = tr('linking'); await relink(txIds, link.id); }, tp('t_confirm', count, v), confirmBtn, k) } }, ico('check'), h('span', { text: tr('confirm') }));
    return h('article', { class: 'sa-item', 'aria-labelledby': id },
      h('div', { class: 'sa-top' }, avatar({ linkLogo: link.logo_data, name: app }), h('div', { class: 'sa-main' },
        h('span', { class: 'nm', id, text: tr('q', { app }) }), link.plan && h('span', { class: 'small muted', text: link.plan }),
        h('span', { class: 'small' }, h('bdi', { text: count === 1 ? tr('d_one', { a, first }) : tp('d', count, { a, first, last }) }))),
        chargesButton({ label: tr('show', { app }), onClick: () => openCharges({ linkId: link.id, merchantId: link.merchant_id, currency: link.currency, amount: link.amount, shared: true, name: app }) })),
      h('div', { class: 'sa-acts' }, confirmBtn,
        h('button', { class: 'btn btn-secondary', type: 'button', 'aria-label': tr('not_x', { app }), text: tr('not'), on: { click: () => notThis(s, root, k) } })));
  }));
  return root;
}

// "Not this": no write until an answer. (a) opens the create dialog (prefilled), (b) marks the charges as normal transactions.
function notThis({ link, txIds, count, linkCount }, root, k) {
  if (busy) return;
  const v = { n: count, app: link.name, a: money(link.amount, link.currency, lang()) };
  ask({ question: tr('fq'), hint: tr('fq_h', v), control: 'choice', label: tr('a_lbl'), saveLabel: tr('cont'), skipLabel: tr('cancel'), onSkip: () => {},
    options: [{ value: 'new', label: tr('a_new') }, { value: 'norm', label: tr('a_norm') }], validate: x => (x ? '' : tr('pick')),
    onSave: async x => {
      if (x === 'norm') { await relink(txIds, null); dataChanged(); toast(tp('t_norm', count, v)); focusAfter(root, k); return; }
      setTimeout(() => openLink({ row: { merchant_id: link.merchant_id, currency: link.currency, amount: link.amount, shared: true }, linkCount, fromTxn: true,
        onClose: async (id, name) => {
          if (!id) return;
          try { await relink(txIds, id); toast(tp('t_new', count, { n: count, app: name })); } catch { toast(tr('t_half')); }
          dataChanged(); focusAfter(root, k);
        } }));
    } });
}

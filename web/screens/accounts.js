// Accounts: one v_accounts query. A row body opens that account's transactions; the pencil opens the edit dialog (name + tags), never nested in the body.
import { h, ico, kids } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, date } from '../format.js';
import { stateLoading, stateError, avatar, listRow, moneyNode, pageHeader, tagChip, notice, bidi } from '../ui.js';
import { load, tag, tags, accountName } from '../data.js';
import { open as openAccount } from '../dialogs/account-edit.js';
import { mask, sortAccounts } from './accounts-calc.js';

const T = {
  en: { title: 'Accounts', count: '{n} accounts', count1: '1 account', hint: 'Totals are in EGP. Charges in US dollars that have no rate yet are not counted.',
    cash: 'Cash', card: 'Card', account: 'Account', ntx1: '1 transaction', ntx: '{n} transactions', last: 'Last {d}', notx: 'No transactions yet',
    open: 'Show transactions of {a}', edit: 'Edit {a}: name and tags', tagsof: 'Tags: {t}', notags: 'No tags', more: 'and {n} more',
    cashonly: 'Bank accounts appear after the Mac syncs your first bank messages.', err: 'Couldn’t load accounts', err_b: 'Your data is safe. Check your connection and try again.' },
  ar: { title: 'الحسابات', count: '{n} حسابات', count1: 'حساب واحد', hint: 'الإجماليات بالجنيه المصري. المعاملات بالدولار التي لا يوجد لها سعر صرف بعد لا تُحتسب.',
    cash: 'نقدي', card: 'بطاقة', account: 'حساب', ntx1: 'معاملة واحدة', ntx: '{n} معاملات', last: 'آخر معاملة {d}', notx: 'لا توجد معاملات بعد',
    open: 'عرض معاملات {a}', edit: 'تعديل {a}: الاسم والوسوم', tagsof: 'الوسوم: {t}', notags: 'بلا وسوم', more: 'و{n} أخرى',
    cashonly: 'تظهر الحسابات البنكية بعد أن يزامن الماك أول رسائل بنكية.', err: 'تعذّر تحميل الحسابات', err_b: 'بياناتك بأمان. تحقق من الاتصال وحاول مرة أخرى.' },
};
const tr = (k, v) => t(T, k, v);
const MAX_TAGS = 3;
const tagName = g => (lang() === 'ar' ? g.name_ar || g.name : g.name);

function row(a) {
  const nm = accountName(a), isCash = a.id === 'cash', none = !(a.tx_count > 0), m = mask(a.id);
  const own = a.tag_ids.map(tag).filter(Boolean);
  const kind = isCash ? tr('cash') : [a.bank, tr(/card/i.test(a.type || '') ? 'card' : 'account')].join(' · ');
  const txs = a.tx_count === 1 ? tr('ntx1') : tr('ntx', { n: a.tx_count });
  const total = money(Number(a.spent_egp), 'EGP', lang());
  const body = listRow({
    lead: avatar({ icon: isCash ? 'cash' : 'card', color: isCash ? 3 : undefined, name: nm }),
    title: h('bdi', { text: nm }),
    meta: [h('span', { class: 'ln' }, kind, m && ' · ', m && h('bdi', { class: 'mono', dir: 'ltr', text: m })),
      h('span', { class: 'ln', text: none ? tr('notx') : `${txs} · ${tr('last', { d: date(a.last_seen, lang(), { day: 'numeric', month: 'short', year: 'numeric' }) })}` })],
    chip: own.length ? h('span', { class: 'tags' }, ...own.slice(0, MAX_TAGS).map(g => tagChip(g)),
      own.length > MAX_TAGS && h('span', { class: 'muted', title: tr('more', { n: own.length - MAX_TAGS }), text: `+${own.length - MAX_TAGS}` })) : null,
    end: none ? h('span', { class: 'muted', text: '—' }) : moneyNode(Number(a.spent_egp), 'EGP'),
    label: `${tr('open', { a: nm })}. ${kind}${m ? `. ${m}` : ''}. ${none ? tr('notx') : `${txs}. ${total}`}. ${own.length ? tr('tagsof', { t: own.map(tagName).join(', ') }) : tr('notags')}`,
    onClick: () => { location.hash = `#transactions?account=${encodeURIComponent(a.id)}`; },
  });
  const edit = h('button', { class: 'icon-btn mrow-edit', type: 'button', 'aria-label': tr('edit', { a: nm }), title: tr('edit', { a: nm }),
    on: { click: () => openAccount(a, { tags: tags(), tagIds: a.tag_ids, count: a.tx_count }) } }, ico('edit'));
  return h('div', { class: none ? 'mrow dim' : 'mrow' }, body, h('div', { class: 'mrow-acts' }, edit));
}

export async function render(container) {
  const body = h('div', { class: 'stack' });
  container.replaceChildren(pageHeader({ title: tr('title') }), body);
  stateLoading(body, { rows: 4 });
  let rows;
  try {
    const [, r] = await Promise.all([load(), db.from('v_accounts').select('*')]);
    if (r.error) throw new Error(r.error.message);
    rows = sortAccounts(r.data, accountName);
  } catch { return stateError(body, { title: tr('err'), body: tr('err_b'), onRetry: () => render(container) }); }
  // Saving fires floosy:data-changed, which re-renders this screen: no onDone refresh needed.
  body.replaceChildren(...kids(h('p', { class: 'small muted', text: `${rows.length === 1 ? tr('count1') : tr('count', { n: rows.length })}. ${tr('hint')}` }),
    rows.length === 1 && rows[0].id === 'cash' && notice({ kind: 'info', body: tr('cashonly') }),
    h('div', { class: 'card lrows' }, ...rows.map(row))));
}

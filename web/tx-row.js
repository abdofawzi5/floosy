// The one transaction row (Transactions, subscription charges dialog). No fetching: the caller passes what a click does.
import { h, ico } from './dom.js';
import { lang, t } from './i18n.js';
import { money, date } from './format.js';
import { chip, listRow, moneyNode } from './ui.js';
import { categoryIcon } from './icons.js';
import { category, name, palVar, rowLabel, accountName } from './data.js';

const T = {
  en: { uncat: 'Uncategorised',
    k_charge: 'Card charge', k_refund: 'Refund', k_declined: 'Declined', k_atm: 'Cash withdrawal', k_xfer_out: 'Transfer out',
    k_xfer_in: 'Transfer in', k_salary: 'Salary', k_card_payment: 'Card payment', k_cash_expense: 'Cash expense', k_other: 'Transaction' },
  ar: { uncat: 'بدون تصنيف',
    k_charge: 'عملية بالبطاقة', k_refund: 'استرداد', k_declined: 'مرفوضة', k_atm: 'سحب نقدي', k_xfer_out: 'تحويل صادر',
    k_xfer_in: 'تحويل وارد', k_salary: 'راتب', k_card_payment: 'سداد بطاقة', k_cash_expense: 'مصروف نقدي', k_other: 'معاملة' },
};
const tr = (k, v) => t(T, k, v);

export const EXPENSE = ['charge', 'refund', 'cash_expense'];
const KIND_ICON = { charge: 'card', refund: 'down', declined: 'x', atm: 'cash', xfer_out: 'out', xfer_in: 'down', salary: 'down', card_payment: 'card', cash_expense: 'cash' };

// What the amount column shows: value, currency, sign, and a class (plus = money in; dim = not counted; declined = struck through).
function amountOf(x, spend) {
  if (x.kind === 'declined') return { n: x.amount, cur: x.currency, cls: 'dim declined' };
  if (x.rate_pending) return { n: x.amount, cur: x.currency, cls: 'dim' };
  const e = Number(x.amount_egp ?? x.amount);
  if (x.kind === 'refund' || x.kind === 'salary' || x.kind === 'xfer_in') return { n: e, cur: 'EGP', sign: true, cls: 'plus' };
  return spend ? { n: -e, cur: 'EGP', sign: true, cls: x.hidden ? 'dim' : '' } : { n: e, cur: 'EGP', cls: 'dim' };
}

// One chip at most (declined, rate pending, hidden, not an expense, manual); tags, USD rate and "edited" live in the row dialog.
const rowChip = (x, spend) => x.kind === 'declined' ? chip.declined() : x.rate_pending ? chip.ratePending() : x.hidden ? chip.hidden()
  : !spend ? chip.notExpense() : x.source === 'manual' ? chip.manual() : null;

// showDate: date first in the meta line (for lists with no day heading). No onClick: a plain row, not a button.
// spent: { amount, currency } shows that as the spent amount instead of EGP (a spending row only; e.g. already converted to USD).
export function txRow(x, { onClick, showDate = false, spent }) {
  const spend = x.is_spend ?? EXPENSE.includes(x.kind); // v_transactions decides (032); kind list for other rows
  const cat = spend ? category(x.category_id) : null;
  const kindName = tr(`k_${x.kind}`) === `k_${x.kind}` ? tr('k_other') : tr(`k_${x.kind}`);
  const title = rowLabel(x) || kindName;
  const where = accountName(x.account_id);
  const first = x.kind === 'declined' ? '' : spend ? (cat ? name(cat, lang()) : tr('uncat')) : kindName;
  const meta = [showDate && date(x.occurred_at, lang(), { day: 'numeric', month: 'short', year: 'numeric' }), first, where].filter(Boolean).join(' · ');
  const icon = h('span', { class: 'cico tx-ic' }, spend ? categoryIcon(cat?.icon) : ico(KIND_ICON[x.kind] || 'list'));
  if (spend) icon.style.setProperty('--c', palVar(cat?.color, cat?.color_hex));
  const a = spent && spend ? { ...amountOf(x, spend), n: -spent.amount, cur: spent.currency } : amountOf(x, spend), c = rowChip(x, spend);
  const label = [title, money(a.n, a.cur, lang(), { sign: a.sign }), meta, c?.textContent].filter(Boolean).join(', ');
  return listRow({ lead: icon, title: h('span', { class: 'merch', dir: 'auto', text: title }), meta, chip: c,
    end: h('span', { class: `tx-a ${a.cls}`.trim() }, moneyNode(a.n, a.cur, { sign: a.sign })), label,
    onClick: onClick && (() => onClick(x)) });
}

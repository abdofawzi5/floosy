// "Cash check" insight card (flag cash_check): ATM cash of the last 30 days not yet matched by logged cash expenses.
import { h } from '../dom.js';
import { db } from '../api.js';
import { lang } from '../i18n.js';
import { money, date } from '../format.js';
import { card, chipOf, disclosure, meter, moneyNode, notice, stateError } from '../ui.js';
import { open as openAdd } from '../dialogs/manual-transaction.js';
import { cashCheck, splitCash } from './cash-check-calc.js';

const T = {
  en: { title: 'Cash check', sub: 'Last 30 days of ATM withdrawals. It is not tied to the month picker.', atm: 'ATM withdrawal',
    sum: '{a} of your ATM cash is not logged yet', sum_b: 'Across {n} withdrawals in the last 30 days. Oldest first.', sum_b1: 'Across 1 withdrawal in the last 30 days. Oldest first.',
    ok: 'Everything is accounted for.', ok_b: 'Your cash expenses cover your ATM withdrawals from the last 30 days.',
    empty: 'No ATM withdrawals in the last 30 days.', empty_b: 'When you take cash out, we will remind you to log what you spend.',
    pend: '{n} cash expense is waiting for an exchange rate, so it is not counted here yet.', pend_n: '{n} cash expenses are waiting for an exchange rate, so they are not counted here yet.',
    m_none: '{a} from {d}’s ATM not logged yet', m_part: '{l} of {d}’s {t} ATM withdrawal not logged yet', m_ok: 'All of {d}’s {t} ATM withdrawal is logged',
    of: '{a} of {t} logged', chip_warn: 'Not logged', chip_ok: 'Accounted for', log: 'Log it', log_l: 'Log {a} from {d}’s ATM withdrawal',
    note: 'This is a prompt, not a balance. Floosy does not know how much cash you still hold.', how: 'How this works',
    r1: 'Each cash expense is matched to the oldest ATM withdrawal that still has money left and was made on or before it.',
    r2: 'If an expense is bigger than that withdrawal, the rest moves to the next oldest one.',
    r3: 'Only withdrawals of the last 30 days are shown. Expenses of the last 90 days are matched, so old cash is spent first.',
    r4: 'Card and bank-transfer spending never counts here.', what: 'Cash, not itemised', err: 'Could not load the cash check.', loading: 'Loading' },
  ar: { title: 'مراجعة النقد', sub: 'سحوبات ATM آخر 30 يومًا. لا ترتبط باختيار الشهر.', atm: 'سحب من ATM',
    sum: '{a} من نقدك المسحوب لم يُسجَّل بعد', sum_b: 'عبر {n} سحوبات في آخر 30 يومًا. الأقدم أولًا.', sum_b1: 'عبر سحب واحد في آخر 30 يومًا. الأقدم أولًا.',
    ok: 'كل شيء محسوب.', ok_b: 'مصروفاتك النقدية تغطي سحوباتك من ATM في آخر 30 يومًا.',
    empty: 'لا توجد سحوبات ATM في آخر 30 يومًا.', empty_b: 'عندما تسحب نقدًا سنذكّرك بتسجيل ما تنفقه.',
    pend: 'مصروف نقدي واحد بانتظار سعر الصرف، فلا يُحسب هنا بعد.', pend_n: '{n} مصروفات نقدية بانتظار سعر الصرف، فلا تُحسب هنا بعد.',
    m_none: '{a} من سحب ATM بتاريخ {d} لم تُسجَّل بعد', m_part: '{l} من سحب ATM بتاريخ {d} ({t}) لم تُسجَّل بعد', m_ok: 'كل سحب ATM بتاريخ {d} ({t}) مسجّل',
    of: '{a} من {t} مسجّل', chip_warn: 'غير مسجّل', chip_ok: 'محسوب', log: 'سجّلها', log_l: 'سجّل {a} من سحب ATM بتاريخ {d}',
    note: 'هذا تنبيه وليس رصيدًا. لا يعرف Floosy كم نقدًا ما زال معك.', how: 'كيف يعمل هذا',
    r1: 'يُربط كل مصروف نقدي بأقدم سحب ATM بقي فيه مال وتم في يوم المصروف أو قبله.',
    r2: 'إذا كان المصروف أكبر من ذلك السحب، ينتقل الباقي إلى السحب الأقدم التالي.',
    r3: 'تظهر سحوبات آخر 30 يومًا فقط. تُربط مصروفات آخر 90 يومًا، فيُنفَق النقد القديم أولًا.',
    r4: 'الإنفاق بالبطاقة أو التحويل البنكي لا يُحسب هنا.', what: 'نقدي، دون تفصيل', err: 'تعذر تحميل مراجعة النقد.', loading: 'جارٍ التحميل' },
};
const tr = k => T[lang()][k] ?? T.en[k];
// Fills {vars} in a string with text or nodes (amounts become LTR spans so they hold in RTL text).
const fill = (k, vars) => tr(k).split(/(\{\w+\})/).map(p => (/^\{\w+\}$/.test(p) ? vars[p.slice(1, -1)] : p));
const cairoDay = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(d);
const dFull = day => date(day, lang(), { weekday: 'short', day: 'numeric', month: 'short' });
const egp = v => moneyNode(v, 'EGP');
const egpTxt = v => money(v, 'EGP', lang()); // plain text for aria-labels

// ctx.today 'YYYY-MM-DD'. One query (flag on only): ATM and cash expenses of the last 90 days.
export async function render(ctx) {
  const sec = (...kids) => card({ title: tr('title'), cls: 'insight full cash-check' }, ...kids);
  const since = new Date(Date.parse(`${ctx.today}T00:00:00Z`) - 92 * 864e5).toISOString();
  const { data, error } = await db.from('v_transactions').select('id, kind, occurred_at, amount_egp').in('kind', ['atm', 'cash_expense']).gte('occurred_at', since);
  if (error) { const body = h('div'), c = sec(body); stateError(body, { title: tr('err'), onRetry: async () => c.replaceWith(await render(ctx)) }); return c; }
  const { withdrawals, expenses, pending } = splitCash(data.map(r => ({ id: r.id, kind: r.kind, day: cairoDay(new Date(r.occurred_at)), egp: r.amount_egp == null ? null : Number(r.amount_egp) })));
  const r = cashCheck(withdrawals, expenses, ctx.today);

  const howBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: tr('how') });
  const howPanel = h('div', { class: 'how' }, h('ul', {}, ...['r1', 'r2', 'r3', 'r4'].map(k => h('li', { class: 'small', text: tr(k) }))));
  disclosure(howBtn, howPanel);
  const how = h('div', {}, howBtn, howPanel);
  const info = pending ? notice({ kind: 'info', role: 'status', body: (pending === 1 ? tr('pend') : tr('pend_n')).replace('{n}', pending) }) : null;
  if (!r.list.length) return sec(h('p', { class: 'small muted', text: tr('sub') }), info, h('div', { class: 'cc-empty' }, h('p', { text: tr('empty') }), h('p', { class: 'small muted', text: tr('empty_b') })), how);

  const done = r.open === 0;
  const summary = h('div', { class: 'cc-sum', 'aria-live': 'polite' }, done
    ? [h('p', { class: 'big' }, chipOf('ok', 'check', tr('ok'))), h('p', { class: 'small muted', text: tr('ok_b') })]
    : [h('p', { class: 'big' }, ...fill('sum', { a: egp(r.left) })), h('p', { class: 'small muted', text: r.open === 1 ? tr('sum_b1') : tr('sum_b').replace('{n}', r.open) })]);
  const items = r.list.map(w => {
    const fin = w.left <= 0;
    const msg = fin ? 'm_ok' : w.logged > 0 ? 'm_part' : 'm_none';
    return h('li', { class: `cc-item${fin ? ' done' : ''}` },
      h('div', { class: 'grow' },
        h('p', { class: 'cc-t' }, h('strong', { text: tr('atm') }), ' ', h('span', { class: 'small muted', text: dFull(w.day) })),
        h('p', {}, ...fill(msg, { a: egp(w.left), l: egp(w.left), t: egp(w.total), d: dFull(w.day) })),
        meter({ value: w.logged, max: w.total, decorative: true }),
        h('div', { class: 'cc-foot' },
          chipOf(fin ? 'ok' : 'warn', fin ? 'check' : 'warn', tr(fin ? 'chip_ok' : 'chip_warn')),
          h('span', { class: 'small muted' }, ...fill('of', { a: egp(w.logged), t: egp(w.total) })),
          fin ? null : h('button', { class: 'btn btn-secondary', type: 'button', 'aria-label': tr('log_l').replace('{a}', egpTxt(w.left)).replace('{d}', dFull(w.day)), text: tr('log'),
            on: { click: () => openAdd({ prefill: { amount: w.left, date: w.day, what: tr('what') } }) } }))));
  });
  return sec(h('p', { class: 'small muted', text: tr('sub') }), summary, info, h('ul', { class: 'cc-list' }, ...items), h('p', { class: 'small muted', text: tr('note') }), how);
}

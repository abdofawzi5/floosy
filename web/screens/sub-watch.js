// Subscription watch cards (design: docs/design/subscription-watch/DESIGN.md): alerts + cancel candidates, mounted by subscriptions.js.
// Only called when isOn('sub_watch'); the one extra query (charge dates) runs here.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { date } from '../format.js';
import { stateLoading, stateEmpty, stateError, toast } from '../ui.js';
import { alerts, cancelCandidates } from './sub-watch-calc.js';

const T = {
  en: { alerts: 'Alerts', alerts_sub: 'Newest first. Dismissing hides an alert until you reload the page.', cand: 'Cancel candidates', cand_sub: 'Worth a second look. Floosy cannot cancel for you.',
    dismiss: 'Dismiss', dismiss_l: 'Dismiss alert for {n}', dismissed: 'Alert dismissed. It returns when you reload.', all_dismissed: 'All alerts dismissed. They return when you reload.',
    a_price: 'Price rise', a_new: 'New', a_back: 'Back again',
    m_price: 'Now {a} {per}, up from {b} (+{p}%) since {d}.', m_new: 'New recurring charge of {a} {per}. First seen {d}, {n} charges so far.', m_back: 'Charged again on {d} after {m} months with no charge.',
    r_price: 'Price rose {p}%', r_notWorth: 'Not worth it', r_back: 'Came back after stopping', yr_cost: '{a} a year if you keep it',
    how_h: 'How candidates are chosen', how_lead: 'A subscription is listed when at least one is true:', how_price: 'Its price rose in the last 12 months.',
    how_notWorth: 'Your latest rating for it is "Not worth it".', how_back: 'It charged again in the last 6 months after it looked stopped.',
    how_p: 'Any one is enough. More reasons rank higher, then by name. We cannot see whether you use an app, so usage is not a reason.',
    no_alerts: 'No alerts right now.', no_alerts_b: 'We tell you about price rises, new recurring charges and charges that come back after stopping.',
    no_cand: 'Nothing to cancel right now.', no_cand_b: 'No subscription matches the reasons below.', err: 'Could not load the alerts.' },
  ar: { alerts: 'التنبيهات', alerts_sub: 'الأحدث أولًا. الإخفاء يخفي التنبيه حتى تعيد تحميل الصفحة.', cand: 'مرشحة للإلغاء', cand_sub: 'تستحق نظرة ثانية. فلوسي لا يستطيع الإلغاء نيابةً عنك.',
    dismiss: 'إخفاء', dismiss_l: 'إخفاء تنبيه {n}', dismissed: 'تم إخفاء التنبيه. يعود عند إعادة التحميل.', all_dismissed: 'تم إخفاء كل التنبيهات. تعود عند إعادة التحميل.',
    a_price: 'ارتفاع السعر', a_new: 'جديد', a_back: 'عاد من جديد',
    m_price: 'أصبح الآن {a} {per}، بعد أن كان {b} (+{p}%) منذ {d}.', m_new: 'رسم متكرر جديد بقيمة {a} {per}. أول ظهور {d}، و{n} رسوم حتى الآن.', m_back: 'تم الخصم مجددًا في {d} بعد {m} أشهر بلا خصم.',
    r_price: 'ارتفع السعر {p}%', r_notWorth: 'لا يستحق', r_back: 'عاد بعد أن بدا متوقفًا', yr_cost: '{a} في السنة إن أبقيته',
    how_h: 'كيف نختار المرشحة', how_lead: 'يظهر الاشتراك إذا تحقق واحد على الأقل مما يلي:', how_price: 'ارتفع سعره خلال آخر 12 شهرًا.',
    how_notWorth: 'آخر تقييم لك له هو "لا يستحق".', how_back: 'خُصم مجددًا خلال آخر 6 أشهر بعد أن بدا متوقفًا.',
    how_p: 'يكفي سبب واحد. كلما زادت الأسباب ارتفع ترتيبه، ثم بالاسم. لا نعرف إن كنت تستخدم التطبيق، لذا الاستخدام ليس سببًا.',
    no_alerts: 'لا توجد تنبيهات الآن.', no_alerts_b: 'ننبهك إلى ارتفاع الأسعار والرسوم المتكررة الجديدة والرسوم التي تعود بعد التوقف.',
    no_cand: 'لا شيء للإلغاء الآن.', no_cand_b: 'لا يوجد اشتراك ينطبق عليه أي سبب من الأسباب أدناه.', err: 'تعذّر تحميل التنبيهات.' },
};
const tr = (k, v) => t(T, k, v);
// Like tr, but {x} may be a DOM node (amounts are bidi spans).
const fill = (k, v = {}) => (T[lang()]?.[k] ?? T.en[k]).split(/(\{\w+\})/).map(p => { const m = /^\{(\w+)\}$/.exec(p); return m ? v[m[1]] : p; }).filter(x => x !== '');

const dismissed = new Set(); // session only, by design
const chip = (cls, icon, text) => h('span', { class: `chip ${cls}` }, ico(icon), text);
const ICON = { price: 'up', new: 'plus', back: 'sub' };

// ctx: { rows (subscriptions), today, line(row, chips), nameOf(id), amt(n, cur), per(row) } from subscriptions.js.
// worthIt: Set of "Not worth it" ids, or null while the worth_it flag/table is off.
export function mountWatch(host, ctx, worthIt = null) {
  const byId = new Map(ctx.rows.map(r => [r.id, r]));
  const alertsHost = h('div'), candHost = h('div');
  host.replaceChildren(alertsHost, candHost);
  const card = (id, title, sub, ...body) => h('section', { class: 'card', 'aria-labelledby': id }, h('h2', { id, tabindex: '-1', text: title }), sub && h('p', { class: 'sub-h', text: sub }), ...body);

  async function run() {
    for (const [hst, id, title, sub] of [[alertsHost, 'h-al', 'alerts', 'alerts_sub'], [candHost, 'h-cd', 'cand', 'cand_sub']]) {
      const body = h('div'); stateLoading(body, { rows: 2 });
      hst.replaceChildren(card(id, tr(title), tr(sub), body));
    }
    const ids = [...new Set(ctx.rows.map(r => r.merchant_id ?? r.id))];
    // shortcut: one page (default 1000 rows) of real charges; page it if someone has more.
    const { data, error } = ids.length ? await db.from('v_transactions').select('merchant_id, occurred_at').eq('kind', 'charge').in('merchant_id', ids) : { data: [] };
    if (error) {
      const body = h('div'); stateError(body, { title: tr('err'), body: ' ', onRetry: run });
      alertsHost.replaceChildren(card('h-al', tr('alerts'), tr('alerts_sub'), body)); candHost.replaceChildren();
      return;
    }
    const subOf = new Map(ctx.rows.map(r => [r.merchant_id ?? r.id, r.id])), dates = {};
    for (const x of data) (dates[subOf.get(x.merchant_id)] ||= []).push(x.occurred_at.slice(0, 10)); // Cairo-vs-UTC edge: day off by one at most
    const list = alerts(ctx.rows, dates, ctx.today), cands = cancelCandidates(ctx.rows, dates, ctx.today, worthIt, ctx.nameOf);
    drawAlerts(list); drawCands(cands);
  }

  function message(a, s) {
    const per = ctx.per(s), d = date(a.on, lang());
    if (a.type === 'price') return fill('m_price', { a: ctx.amt(s.amount, s.currency), per, b: ctx.amt(s.previous_price, s.currency), p: a.pct, d });
    if (a.type === 'new') return fill('m_new', { a: ctx.amt(s.amount, s.currency), per, d, n: a.charges });
    return fill('m_back', { d, m: Math.max(1, Math.round(a.gapDays / 30.4)) });
  }
  const key = a => `${a.type}:${a.id}`;

  function drawAlerts(list) {
    const live = list.filter(a => !dismissed.has(key(a)));
    let body;
    if (!list.length) { body = h('div'); stateEmpty(body, { title: tr('no_alerts'), body: tr('no_alerts_b') }); }
    else if (!live.length) body = h('p', { class: 'muted', role: 'status', text: tr('all_dismissed') });
    else body = h('div', {}, ...live.map(a => {
      const s = byId.get(a.id), name = ctx.nameOf(s.merchant_id ?? s.id);
      return h('div', { class: 'alert-item' }, ctx.line(s, chip(a.type === 'price' ? 'warn' : 'info', ICON[a.type], tr(`a_${a.type}`))),
        h('div', { class: `alert-msg ${a.type}` }, ico(ICON[a.type]), h('p', {}, ...message(a, s)),
          h('button', { class: 'btn btn-ghost', type: 'button', 'aria-label': tr('dismiss_l', { n: name }), text: tr('dismiss'),
            on: { click: () => { dismissed.add(key(a)); drawAlerts(list); toast(tr('dismissed')); (alertsHost.querySelector('.alert-msg .btn') || alertsHost.querySelector('h2')).focus(); } } })));
    }));
    alertsHost.replaceChildren(card('h-al', tr('alerts'), tr('alerts_sub'), body));
  }

  function drawCands(cands) {
    const reason = (w, c) => w === 'price' ? chip('warn', 'up', tr('r_price', { p: c.pct })) : w === 'notWorth' ? chip('warn', 'down', tr('r_notWorth')) : chip('info', 'sub', tr('r_back'));
    let body;
    if (!cands.length) { body = h('div'); stateEmpty(body, { title: tr('no_cand'), body: tr('no_cand_b') }); }
    else body = h('div', {}, ...cands.map(c => {
      const s = byId.get(c.id);
      return h('div', { class: 'alert-item' }, ctx.line(s, c.reasons.map(w => reason(w, c))),
        h('p', { class: 'yr muted alert-msg' }, ...fill('yr_cost', { a: ctx.amt(c.yearlyCost, s.currency) })));
    }));
    const rules = ['price', ...(worthIt ? ['notWorth'] : []), 'back'];
    const how = h('div', { class: 'how' }, h('h3', { text: tr('how_h') }), h('p', { text: tr('how_lead') }),
      h('ul', {}, ...rules.map(k => h('li', { text: tr(`how_${k}`) }))), h('p', { text: tr('how_p') }));
    candHost.replaceChildren(card('h-cd', tr('cand'), tr('cand_sub'), body, how));
  }

  run();
}

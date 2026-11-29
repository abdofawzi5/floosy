// Overview prompt for the weekly check-in (flag checkin): due / continue / done. One small read of the target week.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { date } from '../format.js';
import { weekWindow, streak, cairoDay } from './checkin-calc.js';
import { SPEND_KINDS } from '../rating.js';

const T = {
  en: { title: 'Weekly check-in', due: 'Due', ready: 'Your weekly check-in is ready', cont: 'Continue your check-in', left: '{n} left', n_tx: '{n} transactions', about: 'About 3 minutes',
    start: 'Start check-in', go: 'Continue', done: 'Checked in for {r}', next: 'Next check-in from {d}.', none: 'Nothing to check this week', streak: '{n}-week streak', err: 'Could not load the check-in.', range: '{a} to {b}' },
  ar: { title: 'المراجعة الأسبوعية', due: 'مستحقة', ready: 'مراجعتك الأسبوعية جاهزة', cont: 'تابع مراجعتك', left: 'متبقٍ {n}', n_tx: '{n} معاملات', about: 'نحو 3 دقائق',
    start: 'ابدأ المراجعة', go: 'متابعة', done: 'تمت المراجعة عن {r}', next: 'المراجعة التالية من {d}.', none: 'لا شيء للمراجعة هذا الأسبوع', streak: 'سلسلة {n} أسابيع', err: 'تعذّر تحميل المراجعة.', range: '{a} إلى {b}' },
};
const tr = (k, v) => t(T, k, v);

export async function render(ctx) {
  const w = weekWindow(ctx.today), l = lang();
  const lo = new Date(Date.parse(`${w.start}T00:00:00Z`) - 864e5).toISOString(), hi = new Date(Date.parse(`${w.end}T00:00:00Z`) + 2 * 864e5).toISOString();
  const sec = (...kids) => h('section', { class: 'card insight full checkin-prompt', 'aria-labelledby': 'in-ci' }, h('h2', { id: 'in-ci', text: tr('title') }), ...kids);
  const [tx, ck] = await Promise.all([
    db.from('v_transactions').select('id, occurred_at').in('kind', SPEND_KINDS).gte('occurred_at', lo).lt('occurred_at', hi),
    db.from('checkins').select('week_start').not('done_at', 'is', null).order('week_start', { ascending: false }).limit(60)]);
  if (tx.error || ck.error) return sec(h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('p', { class: 'grow', text: tr('err') })));
  const n = tx.data.filter(r => { const d = cairoDay(r.occurred_at); return d >= w.start && d <= w.end; }).length;
  const done = ck.data.map(r => r.week_start), s = streak(done, w.start);
  const streakEl = s > 0 && h('span', { class: 'streak' }, ico('sparkle'), h('span', { text: tr('streak', { n: s }) }));
  const range = tr('range', { a: date(w.start, l, { weekday: 'short', day: 'numeric', month: 'short' }), b: date(w.end, l, { weekday: 'short', day: 'numeric', month: 'short' }) });
  if (done.includes(w.start) || !n) {
    return sec(h('p', { class: 'big' }, ico('check'), ' ', done.includes(w.start) ? tr('done', { r: range }) : tr('none')), streakEl,
      h('p', { class: 'small muted', text: tr('next', { d: date(w.next, l, { weekday: 'long', day: 'numeric', month: 'short' }) }) }));
  }
  let answered = 0; // same per-device key the check-in screen writes
  try { answered = Object.keys(JSON.parse(localStorage.getItem(`floosy.checkin.${w.start}`)) || {}).length; } catch { /* no resume info */ }
  const left = Math.max(n - answered, 0), resume = answered > 0;
  return sec(h('p', { class: 'big', text: resume ? tr('cont') : tr('ready') }),
    h('div', { class: 'meta' }, h('span', { class: 'chip warn', text: tr('due') }), h('span', { class: 'chip', text: resume ? tr('left', { n: left }) : tr('n_tx', { n }) }), streakEl),
    h('p', { class: 'small muted', text: `${range} · ${tr('about')}` }),
    h('div', { class: 'acts' }, h('a', { class: 'btn btn-primary', href: '#checkin', text: tr(resume ? 'go' : 'start') })));
}

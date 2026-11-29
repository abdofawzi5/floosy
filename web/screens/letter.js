// Monthly letter card (flag letter): the stored plain-text letter for one month from monthly_letters. Never written here.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { monthLabel, prevMonth, date } from '../format.js';
import { monthPicker, errorBanner } from '../ui.js';

const T = {
  en: { title: 'Monthly letter', loading: 'Loading', err: 'Could not load the letter', retry: 'Try again', none: 'No letter for {m} yet',
    how: 'Claude writes it in a chat session. Say this phrase there:', phrase: 'Write my monthly letter for {m}', copy: 'Copy phrase', copied: 'Copied',
    after: 'You will see it here once you approve it in the chat.', open: 'This month is not over yet. A letter can be written after it closes.',
    written: 'Written {d}', wen: 'Written in English', war: 'Written in Arabic', notr: 'Letter text is shown as stored; it is not translated.' },
  ar: { title: 'الرسالة الشهرية', loading: 'جارٍ التحميل', err: 'تعذّر تحميل الرسالة', retry: 'حاول مرة أخرى', none: 'لا توجد رسالة لشهر {m} بعد',
    how: 'يكتبها Claude في جلسة محادثة. قل له هذه العبارة هناك:', phrase: 'اكتب رسالتي الشهرية لشهر {m}', copy: 'انسخ العبارة', copied: 'تم النسخ',
    after: 'ستظهر هنا بعد أن توافق عليها في المحادثة.', open: 'لم ينتهِ هذا الشهر بعد. يمكن كتابة الرسالة بعد إغلاقه.',
    written: 'كُتبت {d}', wen: 'مكتوبة بالإنجليزية', war: 'مكتوبة بالعربية', notr: 'نص الرسالة معروض كما خُزِّن ولا يُترجم.' },
};
const tr = (k, v) => t(T, k, v);

// 12 months ending at `last` ('YYYY-MM'), ascending.
const monthsTo = last => { const a = [last]; while (a.length < 12) a.unshift(prevMonth(a[0])); return a; };

// ctx: { month?, today }. Query runs only when the flag is on (the registry imports this module only then).
export async function render(ctx) {
  const now = ctx.today.slice(0, 7);
  const sec = h('section', { class: 'card insight letter', 'aria-labelledby': 'in-letter' });
  const body = h('div', { class: 'ltr-body' });
  let seq = 0;
  async function show(month) {
    const mine = ++seq;
    body.replaceChildren(h('p', { class: 'muted', role: 'status', text: tr('loading') }));
    const { data, error } = await db.from('monthly_letters').select('lang, body, created_at').eq('month', `${month}-01`);
    if (mine !== seq) return; // a newer month was picked while this loaded
    if (error) return body.replaceChildren(errorBanner(tr('err'), {
      action: h('button', { class: 'btn btn-secondary', type: 'button', text: tr('retry'), on: { click: () => show(month) } }) }));
    const row = data.find(r => r.lang === lang()) ?? data[0];
    const m = monthLabel(month, lang());
    if (row) {
      const paras = row.body.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
      return body.replaceChildren(h('div', { class: 'ltr-text', lang: row.lang, dir: row.lang === 'ar' ? 'rtl' : 'ltr' }, ...paras.map(p => h('p', { text: p }))),
        h('p', { class: 'small muted' }, tr('written', { d: date(row.created_at, lang()) }), ' · ', h('span', { class: 'chip', text: tr(row.lang === 'ar' ? 'war' : 'wen') })),
        row.lang !== lang() && h('p', { class: 'small muted', text: tr('notr') }));
    }
    if (month >= now) return body.replaceChildren(h('div', { class: 'notice info' }, ico('info'), h('p', { class: 'grow', text: tr('open') })));
    const phrase = tr('phrase', { m });
    const btn = h('button', { class: 'btn btn-secondary', type: 'button', text: tr('copy') });
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(phrase); } catch { return; }
      btn.textContent = tr('copied'); setTimeout(() => { btn.textContent = tr('copy'); }, 1500);
    });
    body.replaceChildren(h('p', {}, h('strong', { text: tr('none', { m }) })), h('p', { class: 'small', text: tr('how') }),
      h('p', {}, h('code', { class: 'ltr-phrase', text: phrase })), btn, h('p', { class: 'small muted', text: tr('after') }));
  }
  const months = monthsTo(now), start = months.includes(ctx.month) ? ctx.month : now;
  sec.append(h('div', { class: 'ltr-head' }, h('h2', { id: 'in-letter', text: tr('title') }), monthPicker(months, start, show)), body);
  await show(start);
  return sec;
}

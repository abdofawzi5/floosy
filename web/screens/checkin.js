// Weekly check-in (flag checkin): one card per spending transaction of the last finished Sat..Fri week (Cairo).
// Every answer saves at once; Back reverts the previous card. Which cards were answered is kept in localStorage per week.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { money, date, cairoToday } from '../format.js';
import { bidi, stateLoading, stateEmpty, stateError, toast, dataChanged, categoryChip, tagToggles } from '../ui.js';
import { combobox } from '../combobox.js';
import { ratingToggle, SPEND_KINDS } from '../rating.js';
import { load, category, tag, isOn, pickable, userCategories, merchantName } from '../data.js';
import { render as regretCard } from './regret.js';
import { weekWindow, cardOrder, streak, summary, cairoDay } from './checkin-calc.js';

const T = {
  en: { title: 'Weekly check-in', range: '{a} to {b}', intro: 'Go through last week’s spending. Confirm, fix or skip each one. Every answer saves at once.',
    n_tx: '{n} transactions', n_need: '{n} need a category', streak: '{n}-week streak', start: 'Start check-in', cont: 'Continue', left: '{n} left',
    ok: 'Looks right', choose_first: 'Choose a category first', change: 'Change', skip: 'Skip', back: 'Back', close: 'Close', done: 'Done',
    cat: 'Category', auto: 'Automatic', tags: 'Tags', unsorted: 'Not sorted yet', from_rule: 'Category from your merchant rule',
    worth: 'Worth it?', yes: 'Worth it', no: 'Not worth it', of: '{i} of {n}', saved_ok: 'Confirmed {m}.', fail: 'Couldn’t save. Your answer is not lost: try again.',
    sum_h: 'Week summary', reviewed: 'Reviewed', changed: 'Changed', skipped: 'Skipped', nw: 'Not worth it', spend: 'Week spend', n_skipped: '{n} skipped',
    review_skipped: 'Review skipped', finish: 'Finish check-in', finished: 'Check-in saved. {n}-week streak.', empty: 'Nothing to check this week', empty_b: 'No spending in this week. Your streak is kept.',
    done_h: 'Checked in for {r}', done_b: 'Next check-in from {d}.', load_fail: 'Couldn’t load this week’s transactions.', loading: 'Loading your week', again: 'Try again', later: 'Not now' },
  ar: { title: 'المراجعة الأسبوعية', range: '{a} إلى {b}', intro: 'راجع مصروف الأسبوع الماضي. أكّد كل معاملة أو عدّلها أو تخطَّها. كل إجابة تُحفظ فورًا.',
    n_tx: '{n} معاملات', n_need: '{n} تحتاج تصنيفًا', streak: 'سلسلة {n} أسابيع', start: 'ابدأ المراجعة', cont: 'متابعة', left: 'متبقٍ {n}',
    ok: 'صحيح', choose_first: 'اختر تصنيفًا أولًا', change: 'تغيير', skip: 'تخطَّ', back: 'رجوع', close: 'إغلاق', done: 'تم',
    cat: 'التصنيف', auto: 'تلقائي', tags: 'الوسوم', unsorted: 'لم تُصنَّف بعد', from_rule: 'التصنيف من قاعدة التاجر',
    worth: 'هل تستحق؟', yes: 'تستحق', no: 'لا تستحق', of: '{i} من {n}', saved_ok: 'تم تأكيد {m}.', fail: 'تعذّر الحفظ. إجابتك لم تضع: حاول مرة أخرى.',
    sum_h: 'ملخص الأسبوع', reviewed: 'تمت مراجعتها', changed: 'تغيّرت', skipped: 'تم تخطيها', nw: 'لا تستحق', spend: 'مصروف الأسبوع', n_skipped: 'تم تخطي {n}',
    review_skipped: 'راجع ما تم تخطيه', finish: 'إنهاء المراجعة', finished: 'تم حفظ المراجعة. سلسلة {n} أسابيع.', empty: 'لا شيء للمراجعة هذا الأسبوع', empty_b: 'لا مصروف في هذا الأسبوع. سلسلتك محفوظة.',
    done_h: 'تمت المراجعة عن {r}', done_b: 'المراجعة التالية من {d}.', load_fail: 'تعذّر تحميل معاملات هذا الأسبوع.', loading: 'جارٍ تحميل أسبوعك', again: 'حاول مرة أخرى', later: 'ليس الآن' },
};
const tr = (k, v) => t(T, k, v);
const egp = v => bidi(money(v, 'EGP', lang()));
const rangeTxt = w => tr('range', { a: date(w.start, lang(), { weekday: 'long', day: 'numeric', month: 'short' }), b: date(w.end, lang(), { weekday: 'long', day: 'numeric', month: 'short' }) });
const catOpt = c => ({ value: c.id, label: c.name, labelAr: c.name_ar || c.name, icon: c.icon, color: c.color, colorHex: c.color_hex });
const throwIf = ({ error }) => { if (error) throw error; };

export async function render(container) {
  await load();
  if (!isOn('checkin')) { history.replaceState(null, '', '#overview'); dispatchEvent(new Event('hashchange')); return; } // flag off: no UI, no query
  const worthOn = isOn('worth_it');
  const w = weekWindow(cairoToday());
  const key = `floosy.checkin.${w.start}`;
  const saved = () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const status = saved(); // id -> 'ok' | 'chg' | 'skp'
  const keep = () => { try { localStorage.setItem(key, JSON.stringify(status)); } catch { /* private mode: resume is best effort */ } };

  const body = h('div', { class: 'ci-wrap' });
  container.replaceChildren(h('div', { class: 'page-h' }, h('h1', { text: tr('title') })), body);
  stateLoading(body, { rows: 2 });
  let rows, done;
  try {
    const lo = new Date(Date.parse(`${w.start}T00:00:00Z`) - 864e5).toISOString(), hi = new Date(Date.parse(`${w.end}T00:00:00Z`) + 2 * 864e5).toISOString();
    const [tx, ck] = await Promise.all([
      db.from('v_transactions').select('id, occurred_at, kind, currency, amount, amount_egp, merchant_id, description, category_id, category_override, tag_ids, inherited_tag_ids, worth_it')
        .in('kind', SPEND_KINDS).gte('occurred_at', lo).lt('occurred_at', hi),
      db.from('checkins').select('week_start, done_at').not('done_at', 'is', null).order('week_start', { ascending: false }).limit(60)]);
    throwIf(tx); throwIf(ck);
    rows = cardOrder(tx.data.filter(r => { const d = cairoDay(r.occurred_at); return d >= w.start && d <= w.end; }));
    done = ck.data.map(r => r.week_start);
  } catch { return stateError(body, { title: tr('load_fail'), onRetry: () => render(container) }); }

  let i = 0, phase = 'intro', busy = false, panel = false;
  const snap = new Map(); // id -> state when its card was first shown (Back restores it)
  const hand = r => { const inh = new Set(r.inherited_tag_ids); return new Set(r.tag_ids.filter(x => !inh.has(x))); };
  const streakN = () => streak(done, w.start);
  const streakChip = n => n > 0 && h('span', { class: 'streak' }, ico('sparkle'), h('span', { text: tr('streak', { n }) }));
  const name = r => (r.merchant_id && merchantName(r.merchant_id)) || r.description || '';
  const left = () => rows.filter(r => !status[r.id]).length;

  const refresh = async r => {
    const { data, error } = await db.from('v_transactions').select('category_id, category_override, tag_ids, inherited_tag_ids, worth_it').eq('id', r.id).single();
    if (error) throw error;
    Object.assign(r, data);
  };
  const upd = async (r, rec) => { const q = await db.from('transactions').update(rec).eq('id', r.id).select('id'); throwIf(q); if (!q.data?.length) throw new Error('no row'); await refresh(r); };
  const tagWrite = async (r, tagId, on) => {
    const q = on ? db.from('transaction_tags').insert({ transaction_id: r.id, tag_id: tagId }).select('tag_id')
      : db.from('transaction_tags').delete().eq('transaction_id', r.id).eq('tag_id', tagId).select('tag_id');
    const res = await q; throwIf(res); await refresh(r);
  };
  const changed = r => { const s = snap.get(r.id); return s.override !== r.category_override || s.worth !== r.worth_it || [...hand(r)].sort().join() !== [...s.tags].sort().join(); };

  const advance = async (r, st, msg) => { status[r.id] = st; keep(); if (msg) toast(msg); panel = false; i++; draw(true); };

  // Back: restore the previous card's DB state, forget its answer, show it again.
  const back = async () => {
    if (busy || i === 0) return; busy = true;
    try {
      const p = rows[i - 1], s = snap.get(p.id);
      if (s) {
        const rec = {}; if (s.override !== p.category_override) rec.category_override = s.override; if (s.worth !== p.worth_it) rec.worth_it = s.worth;
        if (Object.keys(rec).length) await upd(p, rec);
        const now = hand(p);
        for (const x of s.tags) if (!now.has(x)) await tagWrite(p, x, true);
        for (const x of now) if (!s.tags.has(x)) await tagWrite(p, x, false);
      }
      delete status[p.id]; keep(); i--; panel = false; phase = 'cards'; draw(true);
    } catch { toast(tr('fail')); } finally { busy = false; }
  };

  const guard = (node, fn) => async (...a) => {
    if (busy) return; busy = true; node().querySelector('.ci-err')?.remove();
    try { await fn(...a); } catch (e) {
      console.error(e);
      node().append(h('div', { class: 'notice err ci-err', role: 'alert' }, ico('warn'), h('p', { class: 'grow', text: tr('fail') })));
    } finally { busy = false; }
  };

  function cardView(r) {
    if (!snap.has(r.id)) snap.set(r.id, { override: r.category_override, worth: r.worth_it, tags: hand(r) });
    const cat = category(r.category_id), uncat = r.category_id === 'uncategorised';
    let el;
    const act = fn => guard(() => el, fn);
    const needCat = uncat && !r.category_override;
    const okBtn = h('button', { class: 'btn btn-primary', type: 'button', text: tr(needCat ? 'choose_first' : 'ok'),
      on: { click: needCat ? () => { panel = true; draw(); } : act(() => advance(r, changed(r) ? 'chg' : 'ok', tr('saved_ok', { m: name(r) }))) } });
    const change = h('button', { class: 'btn btn-secondary', type: 'button', 'aria-expanded': String(panel), text: tr('change'), on: { click: () => { panel = !panel; draw(); } } });
    const skip = h('button', { class: 'btn btn-ghost', type: 'button', text: tr('skip'), on: { click: act(() => advance(r, 'skp')) } });
    let cb;
    const pnl = panel && h('div', { class: 'panel' },
      cb = combobox({ label: tr('cat'), value: r.category_override || '',
        options: [{ value: '', label: tr('auto'), labelAr: tr('auto') }, ...pickable(userCategories(), r.category_override).map(catOpt)],
        onChange: act(async v => { await upd(r, { category_override: v || null }); draw(); }) }),
      h('div', { class: 'grp' }, h('span', { class: 'lbl', text: tr('tags') }),
        tagToggles(allTags.filter(g => !g.disabled || hand(r).has(g.id)), hand(r), act(async (_, g) => { await tagWrite(r, g.id, !hand(r).has(g.id)); }), { label: tr('tags') })),
      h('button', { class: 'btn btn-primary', type: 'button', text: tr('done'), on: { click: act(() => advance(r, changed(r) ? 'chg' : 'ok', tr('saved_ok', { m: name(r) }))) } }));
    el = h('article', { class: 'card ci', tabindex: '-1', 'aria-label': name(r) },
      h('div', { class: 'who' }, h('h2', { class: 'nm', dir: 'auto', text: name(r) })),
      h('div', { class: 'big' }, egp(r.kind === 'refund' ? -Number(r.amount_egp ?? r.amount) : Number(r.amount_egp ?? r.amount))),
      h('div', { class: 'meta' }, h('span', { text: date(r.occurred_at, lang(), { weekday: 'short', day: 'numeric', month: 'short' }) }),
        r.currency !== 'EGP' && bidi(money(Number(r.amount), r.currency, lang())),
        uncat ? h('span', { class: 'chip warn', text: tr('unsorted') }) : categoryChip(cat, lang())),
      !uncat && !r.category_override && h('p', { class: 'help', text: tr('from_rule') }),
      worthOn && h('div', { class: 'grp' }, h('span', { class: 'lbl', text: tr('worth') }),
        ratingToggle({ value: r.worth_it, label: tr('worth'), yes: tr('yes'), no: tr('no'), onChange: async v => { // throws when busy so the toggle puts the old value back
          if (busy) throw new Error('busy'); busy = true;
          try { await upd(r, { worth_it: v }); } finally { busy = false; } } })),
      h('div', { class: 'acts' }, okBtn, h('div', { class: 'row2' }, change, skip)), pnl);
    return el;
  }
  let allTags = [], allCats = [];

  const progress = () => h('div', { class: 'prog', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': rows.length, 'aria-valuenow': i, 'aria-label': tr('of', { i: Math.min(i + 1, rows.length), n: rows.length }) },
    h('div', { class: 't' }, h('span', { text: tr('of', { i: Math.min(i + 1, rows.length), n: rows.length }) })),
    h('div', { class: 'dots' }, ...rows.map((r, k) => h('i', { class: status[r.id] ? { ok: 'ok', chg: 'chg', skp: 'skp' }[status[r.id]] : k === i ? 'cur' : '' }))));
  const topBar = () => h('div', { class: 'sec-h' },
    h('button', { class: 'btn btn-ghost back', type: 'button', disabled: i === 0, on: { click: back } }, ico('chev', 'pv'), tr('back')),
    h('a', { class: 'btn btn-ghost', href: '#overview' }, ico('x'), tr('close')));

  const intro = () => {
    const need = rows.filter(r => r.category_id === 'uncategorised').length, n = streakN(), l = left();
    return h('div', { class: 'card ci' }, h('h2', { text: rangeTxt(w) }), h('p', { class: 'muted', text: tr('intro') }),
      h('div', { class: 'meta' }, h('span', { class: 'chip', text: tr('n_tx', { n: rows.length }) }), need > 0 && h('span', { class: 'chip warn', text: tr('n_need', { n: need }) }), streakChip(n)),
      h('div', { class: 'acts' }, h('button', { class: 'btn btn-primary', type: 'button', text: l < rows.length ? `${tr('cont')} (${tr('left', { n: l })})` : tr('start'),
        on: { click: () => { i = rows.findIndex(r => !status[r.id]); if (i < 0) i = rows.length; phase = 'cards'; draw(true); } } }),
        h('a', { class: 'btn btn-ghost', href: '#overview', text: tr('later') })));
  };

  const finish = h('button', { class: 'btn btn-primary', type: 'button', text: tr('finish') });
  const summaryView = () => {
    const s = summary(rows, status);
    const regretSlot = h('div');
    if (worthOn && rows.length) regretCard({ month: w.end.slice(0, 7), today: w.end, rows: [], categories: allCats, M: egp }).then(n => n && regretSlot.replaceChildren(n)).catch(() => {});
    const stat = (n, label) => h('div', { class: 'stat' }, h('b', {}, n), h('span', { text: label }));
    finish.onclick = async () => {
      finish.disabled = true;
      try {
        // No upsert: week_start has no update grant. Insert, then update if the row already exists.
        let q = await db.from('checkins').insert({ week_start: w.start, done_at: new Date().toISOString(), reviewed: s.reviewed, changed: s.changed });
        if (q.error?.code === '23505') q = await db.from('checkins').update({ done_at: new Date().toISOString(), reviewed: s.reviewed, changed: s.changed }).eq('week_start', w.start);
        throwIf(q);
      } catch { finish.disabled = false; return toast(tr('fail')); }
      done = [...done, w.start]; try { localStorage.removeItem(key); } catch { /* ignore */ }
      toast(tr('finished', { n: streakN() })); dataChanged(); location.hash = '#overview';
    };
    return h('div', { class: 'stack' }, h('div', { class: 'card ci' }, h('h2', { text: tr('sum_h') }), h('p', { class: 'muted', text: rangeTxt(w) }),
      h('div', { class: 'stats' }, stat(s.reviewed, tr('reviewed')), stat(s.changed, tr('changed')), stat(s.skipped, tr('skipped')),
        worthOn ? stat(s.notWorth, tr('nw')) : stat(egp(s.spend), tr('spend'))),
      worthOn && h('p', { class: 'muted' }, `${tr('spend')}: `, egp(s.spend), ` · ${tr('nw')}: `, egp(s.notWorthEgp)),
      streakChip(streakN() + 1),
      worthOn && regretSlot,
      s.skipped > 0 && h('div', { class: 'notice info', role: 'status' }, ico('info'), h('p', { class: 'grow', text: tr('n_skipped', { n: s.skipped }) }),
        h('button', { class: 'btn btn-secondary', type: 'button', text: tr('review_skipped'), on: { click: () => {
          for (const r of rows) if (status[r.id] === 'skp') delete status[r.id];
          keep(); i = rows.findIndex(r => !status[r.id]); phase = 'cards'; draw(true); } } })),
      h('div', { class: 'acts' }, finish)));
  };

  function draw(focus) {
    if (done.includes(w.start)) return stateEmpty(body, { title: tr('done_h', { r: rangeTxt(w) }), body: `${tr('streak', { n: streakN() })}. ${tr('done_b', { d: date(w.next, lang(), { weekday: 'long', day: 'numeric', month: 'short' }) })}`, icon: 'check' });
    if (!rows.length) { // an empty week needs no answers: one Finish keeps the streak
      summaryView();
      return body.replaceChildren(h('div', { class: 'card empty' }, h('div', { class: 'ill' }, ico('check')), h('h2', { text: tr('empty') }), h('p', { class: 'muted', text: tr('empty_b') }), h('div', { class: 'acts' }, finish)));
    }
    if (phase === 'cards' && i >= rows.length) phase = 'summary';
    if (phase === 'intro') return body.replaceChildren(intro());
    if (phase === 'summary') return body.replaceChildren(topBar(), summaryView());
    const c = cardView(rows[i]);
    body.replaceChildren(topBar(), progress(), c);
    if (focus) c.focus();
  }

  const data = await load(); allTags = data.tags; allCats = data.categories;
  draw();
}

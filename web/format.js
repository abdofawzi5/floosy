// Pure formatting helpers: no DOM, no api.js. Digits are Western in both languages.
const TZ = 'Africa/Cairo';
const locale = lang => (lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB');
const DAY = { en: { today: 'Today', yesterday: 'Yesterday' }, ar: { today: 'اليوم', yesterday: 'أمس' } };

const num = n => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// EN `EGP 1,234.50`, AR `1,234.50 ج.م`. opts.sign adds a leading + or −. Wrap with ui.bidi() in the DOM.
export function money(amount, currency = 'EGP', lang = 'en', { sign = false } = {}) {
  const s = (sign ? (amount < 0 ? '−' : '+') : amount < 0 ? '−' : '') + num(Math.abs(amount));
  const code = /^[A-Za-z]{3}$/.test(currency) ? currency.toUpperCase() : 'EGP'; // any 3-letter code prints as itself
  if (lang === 'ar') return `${s} ${code === 'USD' ? 'دولار' : code === 'EGP' ? 'ج.م' : code}`;
  return `${code} ${s}`;
}

export const rate = n => Number(n).toFixed(2);

const fmtParts = (ts, opts) => Object.fromEntries(
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, ...opts }).formatToParts(ts).map(p => [p.type, p.value]));

// 'YYYY-MM-DD' in Cairo for a Date or timestamp.
const cairoDay = ts => { const p = fmtParts(ts, { year: 'numeric', month: '2-digit', day: '2-digit' }); return `${p.year}-${p.month}-${p.day}`; };
export const cairoToday = () => cairoDay(new Date());
export const cairoMonth = ts => cairoDay(new Date(ts)).slice(0, 7);

export function prevMonth(m) {
  const [y, mo] = m.split('-').map(Number);
  return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`;
}

const dayOf = d => (typeof d === 'string' && d.length === 10 ? d : cairoDay(new Date(d)));

// d: 'YYYY-MM-DD' or a timestamp. opts are Intl options.
export const date = (d, lang = 'en', opts = { day: 'numeric', month: 'short' }) =>
  new Intl.DateTimeFormat(locale(lang), { ...opts, timeZone: 'UTC' }).format(new Date(`${dayOf(d)}T00:00:00Z`));

export const monthLabel = (m, lang = 'en') =>
  new Intl.DateTimeFormat(locale(lang), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`));

export function dayLabel(d, lang = 'en') {
  const day = dayOf(d), today = cairoToday();
  const yest = new Date(`${today}T00:00:00Z`); yest.setUTCDate(yest.getUTCDate() - 1);
  const tr = DAY[lang] || DAY.en;
  if (day === today) return tr.today;
  if (day === yest.toISOString().slice(0, 10)) return tr.yesterday;
  return date(day, lang, { weekday: 'short', day: 'numeric', month: 'short', ...(day.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }) });
}

// ISO timestamp for 12:00 Africa/Cairo on 'YYYY-MM-DD'. Noon is far from DST switches (they happen at midnight).
export function cairoNoon(day) {
  const [y, m, d] = day.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, 12);
  const p = fmtParts(guess, { hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const asCairo = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  return new Date(guess - (asCairo - guess)).toISOString();
}

// Integer percents that sum to exactly 100 (all zeros if the total is 0). Ties go to the earlier item.
export function largestRemainder(values) {
  const total = values.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return values.map(() => 0);
  const raw = values.map(v => (v * 100) / total);
  const out = raw.map(x => Math.floor(x + 1e-9));
  let left = 100 - out.reduce((a, b) => a + b, 0);
  raw.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1])
    .slice(0, Math.max(left, 0)).forEach(([, i]) => out[i]++);
  return out;
}

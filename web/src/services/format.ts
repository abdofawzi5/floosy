// Pure formatting helpers: no DOM, no Supabase. Digits are Western in both languages.
export type Lang = 'en' | 'ar';

const TZ = 'Africa/Cairo';
const locale = (lang: Lang) => (lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB');
const DAY: Record<Lang, { today: string; yesterday: string }> = {
  en: { today: 'Today', yesterday: 'Yesterday' },
  ar: { today: 'اليوم', yesterday: 'أمس' },
};

const NUM = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** EN `EGP 1,234.50`, AR `1,234.50 ج.م`. `sign` adds a leading + or −. */
export function money(amount: number, currency = 'EGP', lang: Lang = 'en', { sign = false } = {}): string {
  const s = (sign ? (amount < 0 ? '−' : '+') : amount < 0 ? '−' : '') + NUM.format(Math.abs(amount));
  const code = /^[A-Za-z]{3}$/.test(currency) ? currency.toUpperCase() : 'EGP';
  if (lang === 'ar') return `${s} ${code === 'USD' ? 'دولار' : code === 'EGP' ? 'ج.م' : code}`;
  return `${code} ${s}`;
}

export const rate = (n: number | string): string => Number(n).toFixed(2);

const fmtParts = (ts: number | Date, opts: Intl.DateTimeFormatOptions): Record<string, string> =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: TZ, ...opts }).formatToParts(ts).map((p) => [p.type, p.value]),
  );

export const cairoDay = (ts: number | Date): string => {
  const p = fmtParts(ts, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${p.year}-${p.month}-${p.day}`;
};
/** 'YYYY-MM-DD' in Cairo now. */
export const cairoToday = (): string => cairoDay(new Date());
export const cairoMonth = (ts: number | string | Date): string => cairoDay(new Date(ts)).slice(0, 7);

export function prevMonth(m: string): string {
  const [y = 0, mo = 0] = m.split('-').map(Number);
  return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`;
}

const dayOf = (d: string | number | Date): string =>
  typeof d === 'string' && d.length === 10 ? d : cairoDay(new Date(d));

/** d: 'YYYY-MM-DD' or a timestamp. */
export const date = (
  d: string | number | Date,
  lang: Lang = 'en',
  opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' },
): string =>
  new Intl.DateTimeFormat(locale(lang), { ...opts, timeZone: 'UTC' }).format(new Date(`${dayOf(d)}T00:00:00Z`));

/** Like date(), plus the year when it is not the year of `today` (so rows from several years stay apart). */
export const dateWithYear = (d: string | number | Date, lang: Lang = 'en', today: string = cairoToday()): string =>
  date(d, lang, { day: 'numeric', month: 'short', ...(dayOf(d).slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }) });

export const monthLabel = (m: string, lang: Lang = 'en'): string =>
  new Intl.DateTimeFormat(locale(lang), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${m}-01T00:00:00Z`),
  );

export function dayLabel(d: string | number | Date, lang: Lang = 'en'): string {
  const day = dayOf(d);
  const today = cairoToday();
  const yest = new Date(`${today}T00:00:00Z`);
  yest.setUTCDate(yest.getUTCDate() - 1);
  const tr = DAY[lang];
  if (day === today) return tr.today;
  if (day === yest.toISOString().slice(0, 10)) return tr.yesterday;
  const otherYear = day.slice(0, 4) !== today.slice(0, 4);
  return date(day, lang, { weekday: 'short', day: 'numeric', month: 'short', ...(otherYear && { year: 'numeric' }) });
}

/** ISO timestamp for 12:00 Africa/Cairo on 'YYYY-MM-DD'. Noon is far from DST switches (they happen at midnight). */
export function cairoNoon(day: string): string {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, 12);
  const p = fmtParts(guess, {
    hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  });
  const asCairo = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute));
  return new Date(guess - (asCairo - guess)).toISOString();
}

/** Integer percents that sum to exactly 100 (all zeros if the total is 0). Ties go to the earlier item. */
export function largestRemainder(values: number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return values.map(() => 0);
  const raw = values.map((v) => (v * 100) / total);
  const out = raw.map((x) => Math.floor(x + 1e-9));
  const left = 100 - out.reduce((a, b) => a + b, 0);
  raw
    .map((x, i): [number, number] => [x - (out[i] ?? 0), i])
    .sort((a, b) => b[0] - a[0] || a[1] - b[1])
    .slice(0, Math.max(left, 0))
    .forEach(([, i]) => { out[i] = (out[i] ?? 0) + 1; });
  return out;
}

/** Short weekday names, Monday first. */
export const weekdayNames = (lang: Lang = 'en'): string[] =>
  Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale(lang), { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))));

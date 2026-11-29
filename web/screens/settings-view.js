// Settings > View tab: language, theme, default currency. Mounted by settings.js.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, setLang, t } from '../i18n.js';
import { getTheme, effectiveTheme, setTheme } from '../prefs.js';
import { load, defaultCurrency, isOn, flagsAvailable } from '../data.js';
import { segmented, toast, dataChanged } from '../ui.js';

const T = {
  en: { look: 'Appearance',
    lang: 'Language',
    theme: 'Theme',
    light: 'Light',
    dark: 'Dark',
    cur_t: 'Default currency',
    cur_l: 'Show totals and charts in',
    egp: 'Egyptian pound (EGP)',
    usd: 'US dollar (USD)',
    cur_h: 'Stored amounts never change. Each month is converted with its own saved rate.',
    cur_saved: 'Default currency is now {c}. Stored amounts are unchanged.',
    fail: 'Couldn’t save. Try again.',
    usd_off: 'US dollar view is off. Turn it on under Features to show totals in USD.',
    usd_link: 'Open Features' },
  ar: { look: 'المظهر',
    lang: 'اللغة',
    theme: 'السمة',
    light: 'فاتح',
    dark: 'داكن',
    cur_t: 'العملة الافتراضية',
    cur_l: 'عرض الإجماليات والرسوم بـ',
    egp: 'الجنيه المصري (EGP)',
    usd: 'الدولار الأمريكي (USD)',
    cur_h: 'المبالغ المخزنة لا تتغير أبدًا. يُحوَّل كل شهر بسعره المحفوظ.',
    cur_saved: 'العملة الافتراضية الآن {c}. المبالغ المخزنة لم تتغير.',
    fail: 'تعذّر الحفظ. حاول مرة أخرى.',
    usd_off: 'العرض بالدولار متوقف. شغّله من الميزات لعرض الإجماليات بالدولار.',
    usd_link: 'فتح الميزات' },
};
const tr = (k, v) => t(T, k, v);

export async function render(el) {
  await load();
  const row = (label, ctl) => h('div', { class: 'setrow' }, h('span', { text: label }), ctl);
  // The top bar re-renders on 'floosy:lang' (app.js route()), so it also picks up the new theme icon.
  const pickTheme = v => { setTheme(v); window.dispatchEvent(new Event('floosy:lang')); };
  // usd_view off: USD cannot be picked (a saved USD default stays selected until the flag is switched off, which resets it).
  const usdOff = flagsAvailable() && !isOn('usd_view');
  const curItems = [{ value: 'EGP', label: tr('egp') }, { value: 'USD', label: tr('usd'), disabled: usdOff }];
  let savedCur = defaultCurrency();
  const cur = segmented(curItems, savedCur, async v => {
    if (v === savedCur) return;
    const { error } = await db.from('settings').update({ default_currency: v }).eq('id', true);
    if (error) {
      // segmented() already flipped aria-pressed on click; put it back on the saved currency.
      [...cur.children].forEach((b, i) => b.setAttribute('aria-pressed', String(curItems[i].value === savedCur)));
      return toast(tr('fail'));
    }
    savedCur = v; toast(tr('cur_saved', { c: v })); dataChanged();
  }, { label: tr('cur_l') });
  cur.setAttribute('aria-describedby', 'set-cur-h');

  el.replaceChildren(
    h('section', { class: 'card', 'aria-labelledby': 'h-look' }, h('h2', { id: 'h-look', text: tr('look') }),
      row(tr('lang'), segmented([{ value: 'en', label: 'English', lang: 'en' }, { value: 'ar', label: 'العربية', lang: 'ar' }], lang(), setLang, { label: tr('lang') })),
      row(tr('theme'), segmented([{ value: 'light', label: tr('light') }, { value: 'dark', label: tr('dark') }], getTheme() ?? effectiveTheme(), pickTheme, { label: tr('theme') }))),
    h('section', { class: 'card', 'aria-labelledby': 'h-cur' }, h('h2', { id: 'h-cur', text: tr('cur_t') }),
      h('div', { class: 'field' }, h('span', { class: 'lbl', text: tr('cur_l') }), cur, h('span', { class: 'help', id: 'set-cur-h', text: tr('cur_h') }),
        usdOff && h('div', { class: 'help' }, ico('info'), ' ', tr('usd_off'), ' ', h('a', { href: '#settings?tab=features', text: tr('usd_link') })))));
}

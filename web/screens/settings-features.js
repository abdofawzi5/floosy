// Settings > Features tab: one switch per flag in data.js FLAGS. Mounted by settings.js.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { lang, t } from '../i18n.js';
import { load, FLAGS, isOn, flagsAvailable } from '../data.js';
import { switchControl, toast, dataChanged } from '../ui.js';

const T = {
  en: { title: 'Features', help: 'Switch parts of Floosy on or off. Your data is never deleted; a switched-off feature just hides.',
    later: 'Features are not available yet.', later_b: 'They will appear here once the database update is applied.',
    saved: '{n} is now {s}.', on: 'On', off: 'Off', fail: 'Couldn’t save “{n}”. It is still {s}.', retry: 'Try again' },
  ar: { title: 'الميزات', help: 'شغّل أجزاء من Floosy أو أوقفها. بياناتك لا تُحذف أبدًا؛ الميزة الموقوفة تختفي فقط.',
    later: 'الميزات غير متاحة بعد.', later_b: 'ستظهر هنا بعد تطبيق تحديث قاعدة البيانات.',
    saved: '{n} أصبحت الآن {s}.', on: 'مفعّلة', off: 'متوقفة', fail: 'تعذّر حفظ «{n}». ما زالت {s}.', retry: 'حاول مرة أخرى' },
};
const tr = (k, v) => t(T, k, v);

let saveQueue = Promise.resolve(); // saves run one at a time so a quick second toggle cannot overwrite the first

export async function render(el) {
  await load();
  if (!flagsAvailable()) {
    return el.replaceChildren(h('section', { class: 'card' }, h('h2', { text: tr('title') }),
      h('div', { class: 'notice info', role: 'status' }, ico('info'), h('div', { class: 'grow' }, h('strong', { text: tr('later') }), h('div', { text: tr('later_b') })))));
  }
  const rows = Object.entries(FLAGS).map(([key, f]) => {
    const name = f.name[lang()], other = f.name[lang() === 'ar' ? 'en' : 'ar'];
    const err = h('div', { class: 'err', role: 'alert', hidden: true });
    let sw;
    // Replaces the whole features object (owner update). Turning usd_view off also resets a USD default to EGP.
    const save = next => { const run = saveQueue.then(() => write(next)); saveQueue = run.catch(() => {}); return run; };
    const write = async next => {
      const prev = isOn(key);
      const { settings } = await load();
      const patch = { features: { ...settings.features, [key]: next } };
      if (key === 'usd_view' && !next && settings.default_currency === 'USD') patch.default_currency = 'EGP';
      sw.setAttribute('aria-busy', 'true'); sw.disabled = true;
      const { error } = await db.from('settings').update(patch).eq('id', true);
      sw.removeAttribute('aria-busy'); sw.disabled = false;
      if (error) {
        err.replaceChildren(ico('warn'), h('span', { text: tr('fail', { n: name, s: tr(prev ? 'on' : 'off') }) }),
          h('button', { type: 'button', class: 'btn btn-secondary', text: tr('retry'), on: { click: () => sw.click() } }));
        err.hidden = false;
        throw new Error(error.message);
      }
      err.hidden = true;
      Object.assign(settings, patch);
      toast(tr('saved', { n: name, s: tr(next ? 'on' : 'off') }));
      dataChanged();
    };
    sw = switchControl({ name, on: isOn(key), onChange: save });
    return h('div', { class: 'setrow' },
      h('div', {}, h('strong', { text: name }), h('div', { class: 'help', text: f.desc[lang()] }), h('div', { class: 'help', lang: lang() === 'ar' ? 'en' : 'ar', text: other }), err), sw);
  });
  el.replaceChildren(h('section', { class: 'card' }, h('h2', { text: tr('title') }), h('p', { class: 'help', text: tr('help') }), ...rows));
}

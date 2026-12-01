// Colour field for category and tag dialogs: 10 preset swatches + an 11th Custom swatch (native colour input,
// hex field, non-blocking warnings). colorField({ name, labelId, color, hex, others }) -> { node, value, valid, focus }.
// others: [{ name, color, hex }] = every OTHER category/tag (disabled included; caller skips the edited item).
import { h, ico } from './dom.js';
import { lang, t } from './i18n.js';
import { isHex, warnings, PRESETS } from './color-utils.js';
import { palVar } from './data.js';

const COLORS = [['Violet', 'بنفسجي'], ['Green', 'أخضر'], ['Cyan', 'سماوي'], ['Pink', 'وردي'], ['Gold', 'ذهبي'], ['Plum', 'برقوقي'], ['Red', 'أحمر'], ['Teal', 'تركوازي'], ['Orange', 'برتقالي'], ['Blue', 'أزرق']];
const T = {
  en: { custom: 'Custom colour', pick: 'Colour picker', hex: 'Hex colour', hex_h: 'A # and six digits, like #3A7BD5.', err: 'Enter a colour like #3A7BD5: a # and six digits (0 to 9, A to F).',
    prev: 'Preview', prev_t: 'Sample', on: 'Custom colour selected. Enter a hex code or use the colour picker.',
    pale: 'Pale on the light theme: it may be hard to see. A darker shade works better.', dark: 'Very dark on the dark theme: it may be hard to see. A lighter shade works better.',
    close: 'Very close to the colour of {n}. You can still save.', also: 'Also used by {n}', curated: 'Pick one of 10 preset colours, or Custom for any colour.' },
  ar: { custom: 'لون مخصص', pick: 'منتقي الألوان', hex: 'اللون بصيغة Hex', hex_h: 'علامة # وستة أرقام، مثل #3A7BD5.', err: 'أدخل لونًا مثل #3A7BD5: علامة # وستة أرقام (0 إلى 9، A إلى F).',
    prev: 'معاينة', prev_t: 'نموذج', on: 'تم اختيار لون مخصص. أدخل رمز Hex أو استخدم منتقي الألوان.',
    pale: 'باهت في المظهر الفاتح وقد يصعب رؤيته. الأفضل درجة أغمق.', dark: 'داكن جدًا في المظهر الداكن وقد يصعب رؤيته. الأفضل درجة أفتح.',
    close: 'قريب جدًا من لون {n}. يمكنك الحفظ رغم ذلك.', also: 'مستخدم أيضًا في {n}', curated: 'اختر أحد 10 ألوان جاهزة، أو «مخصص» لأي لون.' },
};
const tr = (k, v) => t(T, k, v);
const DEFAULT_HEX = '#3A7BD5';

// Native radio group of 48px faces: items are [value, face, label].
export function radios(groupName, labelId, items, current) {
  return h('div', { class: 'opts', role: 'radiogroup', 'aria-labelledby': labelId },
    ...items.map(([value, face, label]) => h('label', { class: 'opt' },
      h('input', { type: 'radio', name: groupName, value: String(value), checked: String(current) === String(value) }),
      face, h('span', { class: 'tick' }, ico('check')), h('span', { class: 'sr', text: label }))));
}

export function colorField({ name, labelId, color, hex, others = [] }) {
  const ar = lang() === 'ar', list = names => names.join(ar ? '، ' : ', ');
  let preset = color ?? 0, custom = isHex(hex), last = custom ? hex.toUpperCase() : DEFAULT_HEX;
  const faces = COLORS.map(([en, a], i) => { const f = h('span', { class: 'face sw-face' }); f.style.background = palVar(i); return [i, f, ar ? a : en]; });
  faces.push(['custom', h('span', { class: 'face sw-face sw-custom' }, ico('pipette')), tr('custom')]);

  const pick = h('input', { type: 'color', id: `${name}-pick`, class: 'cpick', value: last.toLowerCase() });
  const hexIn = h('input', { id: `${name}-hex`, class: 'input', dir: 'ltr', lang: 'en', maxlength: 7, autocomplete: 'off', spellcheck: 'false', placeholder: DEFAULT_HEX, value: last, 'aria-describedby': `${name}-hex-h ${name}-hex-e` });
  const err = h('span', { class: 'err', id: `${name}-hex-e`, hidden: true }, ico('warn'), h('span', { text: tr('err') }));
  const chip = h('span', { class: 'tg' }, ico('tag'), h('span', { text: tr('prev_t') }));
  const panel = h('div', { class: 'cust', hidden: !custom },
    h('div', { class: 'cust-row' },
      h('div', { class: 'field' }, h('label', { for: pick.id, text: tr('pick') }), pick),
      h('div', { class: 'field grow' }, h('label', { for: hexIn.id, text: tr('hex') }), hexIn)),
    h('span', { class: 'help', id: `${name}-hex-h`, text: tr('hex_h') }), err,
    h('div', { class: 'cust-prev' }, h('span', { class: 'small muted', text: tr('prev') }), chip));
  const warn = h('div', { class: 'cwarns', role: 'status' });
  const hint = h('span', { class: 'help', 'aria-live': 'polite' });
  const node = h('div', { 'data-cf': name }, radios(name, labelId, faces, custom ? 'custom' : preset), panel, warn, hint, h('span', { class: 'help', text: tr('curated') }));

  const valid = () => !custom || isHex(hexIn.value.trim());
  function update(src) {
    const v = node.querySelector(`[name="${name}"]:checked`).value;
    custom = v === 'custom';
    if (!custom) preset = Number(v);
    panel.hidden = !custom;
    warn.replaceChildren();
    hint.textContent = '';
    if (!custom) {
      const same = others.filter(o => !isHex(o.hex) && o.color === preset).map(o => o.name);
      hint.textContent = same.length ? tr('also', { n: list(same) }) : '';
    } else {
      if (src === 'pick') hexIn.value = pick.value.toUpperCase();
      const ok = valid();
      if (ok) { last = hexIn.value.trim().toUpperCase(); pick.value = last.toLowerCase(); chip.style.setProperty('--c', last); }
      hexIn.setAttribute('aria-invalid', String(!ok)); err.hidden = ok;
      if (ok) {
        const close = others.filter(o => warnings(last, isHex(o.hex) ? [o.hex] : [PRESETS.light[o.color], PRESETS.dark[o.color]]).codes.includes('close')).map(o => o.name);
        const msgs = [...warnings(last).codes.filter(c => c !== 'close').map(c => tr(c)), close.length && tr('close', { n: list(close) })].filter(Boolean);
        warn.append(...msgs.map(m => h('p', { class: 'cw' }, ico('warn'), h('span', { text: m }))));
      }
      if (src === 'radio') warn.prepend(h('p', { class: 'sr', text: tr('on') }));
    }
  }
  node.addEventListener('input', ev => update(ev.target.type === 'color' ? 'pick' : ev.target.type === 'radio' ? 'radio' : 'hex'));
  update('init');
  return {
    node, valid, focus: () => hexIn.focus(),
    // color: preset index (kept as the fallback when custom); hex: uppercase #RRGGBB or null. Invalid text keeps the last valid colour.
    value: () => ({ color: preset, hex: custom ? last : null }),
  };
}

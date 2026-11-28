import { h, ico, logo } from './dom.js';
import { t, lang } from './i18n.js';
import { signIn } from './api.js';

const T = {
  en: {
    title: 'Sign in', sub: 'We’ll email you a link. No password.', email: 'Email', help: 'Use the address you signed up with.', send: 'Send link',
    err: 'Enter a valid email address.', sent: 'Check your email', sentBody: 'We sent a link to {e}. Open it on this device.', again: 'Send again', other: 'Use a different email',
    fail: 'We couldn’t send the link. Check the address and try again, or wait a minute if you asked several times.',
  },
  ar: {
    title: 'تسجيل الدخول', sub: 'سنرسل لك رابطًا على بريدك. بدون كلمة مرور.', email: 'البريد الإلكتروني', help: 'استخدم العنوان الذي سجلت به.', send: 'إرسال الرابط',
    err: 'أدخل عنوان بريد إلكتروني صحيحًا.', sent: 'تحقق من بريدك', sentBody: 'أرسلنا رابطًا إلى {e}. افتحه على هذا الجهاز.', again: 'إرسال مرة أخرى', other: 'استخدام بريد آخر',
    fail: 'تعذّر إرسال الرابط. تحقق من العنوان وحاول مرة أخرى، أو انتظر دقيقة إذا طلبت عدة مرات.',
  },
};
const tr = (k, v) => t(T, k, v);
const S = { step: 'form', email: '' }; // kept at module level so a language or theme switch does not lose it
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Signed-out users never learn which emails exist: a refused sign-up (422 otp_disabled) looks like success.
async function send(root, tools) {
  const { error } = await signIn(S.email);
  S.step = !error || error.status === 422 || error.code === 'otp_disabled' ? 'sent' : 'fail';
  renderLogin(root, tools);
}

export function renderLogin(root, tools) {
  const sentBody = () => {
    const [a, b] = tr('sentBody', { e: '{e}' }).split('{e}');
    return h('p', { class: 'muted' }, a, h('bdi', { dir: 'ltr', text: S.email }), b);
  };
  const sent = h('div', { class: 'card stack', role: 'status' },
    h('div', { class: 'empty' }, h('div', { class: 'ill' }, ico('check')), h('h2', { text: tr('sent') }), sentBody()),
    h('button', { class: 'btn btn-secondary block', type: 'button', on: { click: e => { e.target.disabled = true; send(root, tools); } } }, tr('again')),
    h('button', { class: 'btn btn-ghost block', type: 'button', on: { click: () => { S.step = 'form'; renderLogin(root, tools); } } }, tr('other')));

  const input = h('input', { id: 'em', class: 'input', type: 'email', autocomplete: 'email', inputmode: 'email', dir: 'ltr', value: S.email, 'aria-describedby': 'em-h' });
  const errSpan = h('span', { class: 'err', id: 'em-e', hidden: true }, ico('warn'), h('span', { text: tr('err') }));
  const btn = h('button', { class: 'btn btn-primary block', type: 'submit' }, tr('send'));
  const form = h('form', { class: 'card stack', novalidate: true, on: { submit: async ev => {
    ev.preventDefault();
    S.email = input.value.trim();
    const bad = !EMAIL.test(S.email);
    input.setAttribute('aria-invalid', bad); errSpan.hidden = !bad;
    input.setAttribute('aria-describedby', bad ? 'em-e em-h' : 'em-h');
    if (bad) return input.focus();
    btn.disabled = true; await send(root, tools);
  } } },
    h('div', { class: 'field' }, h('label', { for: 'em', text: tr('email') }), input, h('span', { class: 'help', id: 'em-h', text: tr('help') }), errSpan), btn);

  const fail = h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('p', { class: 'grow', text: tr('fail') }));
  root.replaceChildren(h('div', { class: 'login' },
    h('div', { class: 'brand' }, logo(), lang() === 'ar' ? h('span', { lang: 'ar', text: 'فلوسي' }) : h('span', { class: 'lat', text: 'floosy' })),
    h('div', { class: 'login-c' }, h('h1', { text: tr('title') }), h('p', { class: 'muted', text: tr('sub') })),
    h('div', { class: 'login-tools' }, ...tools()),
    ...(S.step === 'sent' ? [sent] : S.step === 'fail' ? [fail, form] : [form])));
  document.title = `floosy · ${tr('title')}`;
}

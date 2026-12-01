import { h, logo } from './dom.js';
import { t, lang } from './i18n.js';
import { signIn } from './api.js';
import { field, notice } from './ui.js';

const T = {
  en: {
    title: 'Sign in', sub: 'We’ll email you a link. No password.', email: 'Email', help: 'Use the address you signed up with.', send: 'Send link', sending: 'Sending…',
    err: 'Enter a valid email address.', sent: 'Check your email', sentBody: 'We sent a link to {e}. Open it on this device.', again: 'Send again', other: 'Use a different email',
    fail: 'We couldn’t send the link. Check the address and try again, or wait a minute if you asked several times.',
  },
  ar: {
    title: 'تسجيل الدخول', sub: 'سنرسل لك رابطًا على بريدك. بدون كلمة مرور.', email: 'البريد الإلكتروني', help: 'استخدم العنوان الذي سجلت به.', send: 'إرسال الرابط', sending: 'جارٍ الإرسال…',
    err: 'أدخل عنوان بريد إلكتروني صحيحًا.', sent: 'تحقق من بريدك', sentBody: 'أرسلنا رابطًا إلى {e}. افتحه على هذا الجهاز.', again: 'إرسال مرة أخرى', other: 'استخدام بريد آخر',
    fail: 'تعذّر إرسال الرابط. تحقق من العنوان وحاول مرة أخرى، أو انتظر دقيقة إذا طلبت عدة مرات.',
  },
};
const tr = (k, v) => t(T, k, v);
const S = { step: 'form', email: '', focus: 'input' }; // kept at module level so a language or theme switch does not lose it. focus: where to put focus after the next paint.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Signed-out users never learn which emails exist: a refused sign-up (422 otp_disabled) looks like success.
async function send(root, tools) {
  const { error } = await signIn(S.email);
  S.step = !error || error.status === 422 || error.code === 'otp_disabled' ? 'sent' : 'fail';
  S.focus = S.step === 'sent' ? 'result' : 'input';
  renderLogin(root, tools);
}

const busy = btn => { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = tr('sending'); };

export function renderLogin(root, tools) {
  const sentBody = () => {
    const [a, b] = tr('sentBody', { e: '{e}' }).split('{e}');
    return h('p', { class: 'muted' }, a, h('bdi', { dir: 'ltr', text: S.email }), b);
  };
  const sentTitle = h('h2', { tabindex: '-1', text: tr('sent') });
  const sent = h('div', { class: 'stack', role: 'status' }, sentTitle, sentBody(),
    h('button', { class: 'btn btn-secondary block', type: 'button', text: tr('again'), on: { click: e => { busy(e.target); send(root, tools); } } }),
    h('button', { class: 'btn btn-ghost block', type: 'button', text: tr('other'), on: { click: () => { S.step = 'form'; S.focus = 'input'; renderLogin(root, tools); } } }));

  const input = h('input', { id: 'em', class: 'input', type: 'email', autocomplete: 'email', inputmode: 'email', dir: 'ltr', value: S.email });
  const f = field('em', tr('email'), input, { help: tr('help') });
  input.setAttribute('aria-describedby', 'em-h');
  const btn = h('button', { class: 'btn btn-primary block', type: 'submit', text: tr('send') });
  const form = h('form', { class: 'stack', novalidate: true, on: { submit: async ev => {
    ev.preventDefault();
    S.email = input.value.trim();
    const bad = !EMAIL.test(S.email);
    f.show(bad ? tr('err') : '');
    if (bad) return input.focus();
    busy(btn); await send(root, tools);
  } } }, f.node, btn);

  const step = S.step === 'sent' ? [sent] : S.step === 'fail' ? [notice({ kind: 'err', body: tr('fail') }), form] : [form];
  root.replaceChildren(h('div', { class: 'login' },
    h('div', { class: 'brand' }, logo(), lang() === 'ar' ? h('span', { lang: 'ar', text: 'فلوسي' }) : h('span', { class: 'lat', text: 'floosy' })),
    h('div', { class: 'card stack' }, h('div', { class: 'login-c' }, h('h1', { text: tr('title') }), h('p', { class: 'muted', text: tr('sub') })), ...step,
      h('div', { class: 'login-tools' }, ...tools()))));
  document.title = `floosy · ${tr('title')}`;
  (S.focus === 'result' ? sentTitle : S.focus === 'input' ? input : null)?.focus();
  S.focus = '';
}

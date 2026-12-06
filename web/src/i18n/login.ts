import { defineStrings } from './useT';

export const loginStrings = defineStrings({
  en: {
    brand: 'floosy', title: 'Sign in', sub: 'We’ll email you a link. No password.', email: 'Email', help: 'Use the address you signed up with.',
    send: 'Send link', sending: 'Sending…', err: 'Enter a valid email address.', sent: 'Check your email',
    sentBody: 'We sent a link to {e}. Open it on this device.', again: 'Send again', other: 'Use a different email',
    fail: 'We couldn’t send the link. Check the address and try again, or wait a minute if you asked several times.',
    loading: 'Loading',
    expired: 'That sign-in link has expired or is invalid. Send a new one.',
  },
  ar: {
    brand: 'فلوسي', title: 'تسجيل الدخول', sub: 'سنرسل لك رابطًا على بريدك. بدون كلمة مرور.', email: 'البريد الإلكتروني', help: 'استخدم العنوان الذي سجلت به.',
    send: 'إرسال الرابط', sending: 'جارٍ الإرسال…', err: 'أدخل عنوان بريد إلكتروني صحيحًا.', sent: 'تحقق من بريدك',
    sentBody: 'أرسلنا رابطًا إلى {e}. افتحه على هذا الجهاز.', again: 'إرسال مرة أخرى', other: 'استخدام بريد آخر',
    fail: 'تعذّر إرسال الرابط. تحقق من العنوان وحاول مرة أخرى، أو انتظر دقيقة إذا طلبت عدة مرات.',
    loading: 'جارٍ التحميل',
    expired: 'انتهت صلاحية رابط تسجيل الدخول أو أنه غير صالح. أرسل رابطًا جديدًا.',
  },
});

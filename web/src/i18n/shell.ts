import { defineStrings } from './useT';

// Route labels match web/app.js T; the rest is shell chrome.
export const shellStrings = defineStrings({
  en: {
    overview: 'Overview', transactions: 'Transactions', review: 'Review', reviewCount: 'Review, {n} to review', subscriptions: 'Subscriptions', merchants: 'Merchants',
    accounts: 'Accounts', report: 'Report', checkin: 'Check-in', settings: 'Settings',
    brand: 'floosy', main: 'Main', skip: 'Skip to content', out: 'Sign out', add: 'Add transaction', loading: 'Loading',
    loadFail: 'This screen did not load', loadFailBody: 'Check your connection and try again.', retry: 'Try again',
    outFail: 'Couldn’t sign out. Try again.',
  },
  ar: {
    overview: 'نظرة عامة', transactions: 'المعاملات', review: 'المراجعة', reviewCount: 'المراجعة، {n} بحاجة إلى مراجعة', subscriptions: 'الاشتراكات', merchants: 'التجار',
    accounts: 'الحسابات', report: 'التقرير', checkin: 'المراجعة الأسبوعية', settings: 'الإعدادات',
    brand: 'فلوسي', main: 'القائمة الرئيسية', skip: 'تخطَّ إلى المحتوى', out: 'تسجيل الخروج', add: 'إضافة معاملة', loading: 'جارٍ التحميل',
    loadFail: 'لم يتم تحميل هذه الشاشة', loadFailBody: 'تحقق من اتصالك وحاول مرة أخرى.', retry: 'حاول مرة أخرى',
    outFail: 'تعذّر تسجيل الخروج. حاول مرة أخرى.',
  },
});

import { defineStrings } from './useT';

export const accountsStrings = defineStrings({
  en: {
    title: 'Accounts', count: '{n} accounts', count1: '1 account', hint: 'Totals are in EGP. Charges in US dollars that have no rate yet are not counted.',
    cash: 'Cash', card: 'Card', account: 'Account', ntx1: '1 transaction', ntx: '{n} transactions', last: 'Last {d}', notx: 'No transactions yet',
    open: 'Show transactions of {a}', edit: 'Edit {a}: name and tags', tagsof: 'Tags: {t}', notags: 'No tags', more: 'and {n} more',
    cashonly: 'Bank accounts appear after the Mac syncs your first bank messages.', empty: 'No accounts yet', emptyBody: 'Accounts appear after the Mac syncs your first bank messages.',
    loading: 'Loading accounts', err: 'Couldn’t load accounts', errBody: 'Your data is safe. Check your connection and try again.', retry: 'Try again', tagsErr: 'Couldn’t load tags, so tags may not show. Try again later.',
    dTitle: 'Edit account', name: 'Name', nameHelp: 'Leave empty to use the default name.', reset: 'Reset to default name',
    tags: 'Tags', tagsHelp: 'These tags apply to every past and future transaction of this account.', applies: 'Applies to {n} transactions now, and to every new one.',
    noTags: 'You have no tags yet. Create them in Settings.', facts: 'From your bank messages. These cannot be changed.', bank: 'Bank', type: 'Type',
    num: 'Account number', none: 'Not in the messages', save: 'Save', saving: 'Saving…', cancel: 'Cancel', close: 'Close',
    eName: 'Enter a name up to 60 characters, or leave it empty to use the default name.', done: 'Saved {a}.', fail: 'Couldn’t save. Nothing was changed. Try again.',
    disabled: 'disabled',
  },
  ar: {
    title: 'الحسابات', count: '{n} حسابات', count1: 'حساب واحد', hint: 'الإجماليات بالجنيه المصري. المعاملات بالدولار التي لا يوجد لها سعر صرف بعد لا تُحتسب.',
    cash: 'نقدي', card: 'بطاقة', account: 'حساب', ntx1: 'معاملة واحدة', ntx: '{n} معاملات', last: 'آخر معاملة {d}', notx: 'لا توجد معاملات بعد',
    open: 'عرض معاملات {a}', edit: 'تعديل {a}: الاسم والوسوم', tagsof: 'الوسوم: {t}', notags: 'بلا وسوم', more: 'و{n} أخرى',
    cashonly: 'تظهر الحسابات البنكية بعد أن يزامن الماك أول رسائل بنكية.', empty: 'لا توجد حسابات بعد', emptyBody: 'تظهر الحسابات بعد أن يزامن الماك أول رسائل بنكية.',
    loading: 'جارٍ تحميل الحسابات', err: 'تعذّر تحميل الحسابات', errBody: 'بياناتك بأمان. تحقق من الاتصال وحاول مرة أخرى.', retry: 'حاول مرة أخرى', tagsErr: 'تعذّر تحميل الوسوم، لذا قد لا تظهر. حاول لاحقًا.',
    dTitle: 'تعديل الحساب', name: 'الاسم', nameHelp: 'اتركه فارغًا لاستخدام الاسم الافتراضي.', reset: 'العودة إلى الاسم الافتراضي',
    tags: 'الوسوم', tagsHelp: 'تنطبق هذه الوسوم على كل معاملة سابقة ومستقبلية لهذا الحساب.', applies: 'تنطبق الآن على {n} معاملات، وعلى كل معاملة جديدة.',
    noTags: 'ليس لديك وسوم بعد. أنشئها من الإعدادات.', facts: 'من رسائل البنك. لا يمكن تغييرها.', bank: 'البنك', type: 'النوع',
    num: 'رقم الحساب', none: 'غير موجود في الرسائل', save: 'حفظ', saving: 'جارٍ الحفظ…', cancel: 'إلغاء', close: 'إغلاق',
    eName: 'أدخل اسمًا حتى 60 حرفًا، أو اتركه فارغًا لاستخدام الاسم الافتراضي.', done: 'تم حفظ {a}.', fail: 'تعذّر الحفظ. لم يتغير شيء. حاول مرة أخرى.',
    disabled: 'معطّل',
  },
});

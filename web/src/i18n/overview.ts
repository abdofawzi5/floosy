import { defineStrings } from './useT';

export const overviewStrings = defineStrings({
  en: {
    title: 'Overview', loading: 'Loading', errTitle: 'Could not load Overview', errBody: 'Check your connection and try again.', retry: 'Try again',
    month: 'Month', prevMonth: 'Previous month', nextMonth: 'Next month', latest: 'Latest bank SMS: {d}',
    empty: 'No spending in {m}', emptyBody: 'Spending appears here after the next sync or when you add a transaction.',
    kSal: 'Salary', kSalHint: 'Received in {m}', kSalNone: 'No salary seen yet',
    kAvg: 'Average per day', kAvgSoFar: 'Over {d} days so far', kAvgClosed: 'Over {d} days',
    kTx: 'Transactions', kTxHint: 'Purchases and fees this month', kTxNone: 'None yet',
    kFix: 'Subscriptions and instalments', kFixHint: 'Subscriptions {a} · Instalments {b}', kFixNone: 'None this month',
    vsUp: '{p}% more than {m}', vsDown: '{p}% less than {m}',
    missTitle: 'No rate for {m}', missBody: 'This month cannot be shown in US dollars. Add a rate, or switch back to EGP in Settings.', addRate: 'Add rate',
    estBody: 'No rate saved for {m}. Using the {m2} rate ({r}). Figures for this month are estimates.',
    usdBody: 'Shown in US dollars at {r} EGP per 1 USD ({m} rate).', openSettings: 'Open Settings',
  },
  ar: {
    title: 'نظرة عامة', loading: 'جارٍ التحميل', errTitle: 'تعذر تحميل النظرة العامة', errBody: 'تحقق من الاتصال وحاول مرة أخرى.', retry: 'حاول مرة أخرى',
    month: 'الشهر', prevMonth: 'الشهر السابق', nextMonth: 'الشهر التالي', latest: 'آخر رسالة من البنك: {d}',
    empty: 'لا مصروفات في {m}', emptyBody: 'تظهر المصروفات هنا بعد المزامنة التالية أو عند إضافة معاملة.',
    kSal: 'الراتب', kSalHint: 'المستلم في {m}', kSalNone: 'لم يصل راتب بعد',
    kAvg: 'المتوسط اليومي', kAvgSoFar: 'على مدى {d} يومًا حتى الآن', kAvgClosed: 'على مدى {d} يومًا',
    kTx: 'المعاملات', kTxHint: 'مشتريات ورسوم هذا الشهر', kTxNone: 'لا شيء بعد',
    kFix: 'الاشتراكات والأقساط', kFixHint: 'الاشتراكات {a} · الأقساط {b}', kFixNone: 'لا شيء هذا الشهر',
    vsUp: 'أكثر بنسبة {p}% من {m}', vsDown: 'أقل بنسبة {p}% من {m}',
    missTitle: 'لا يوجد سعر لشهر {m}', missBody: 'لا يمكن عرض هذا الشهر بالدولار. أضف سعرًا أو عد إلى الجنيه من الإعدادات.', addRate: 'أضف سعرًا',
    estBody: 'لا يوجد سعر محفوظ لشهر {m}. نستخدم سعر {m2} ({r}). أرقام هذا الشهر تقديرية.',
    usdBody: 'المبالغ بالدولار الأمريكي بسعر {r} جنيه لكل دولار ({m}).', openSettings: 'افتح الإعدادات',
  },
});

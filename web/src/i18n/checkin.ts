import { defineStrings } from './useT';

// Ported from web/screens/checkin.js and regret.js.
export const checkinStrings = defineStrings({
  en: {
    title: 'Weekly check-in', range: '{a} to {b}', intro: 'Go through last week’s spending. Confirm, fix or skip each one. Every answer saves at once.',
    nTx: '{n} transactions', nNeed: '{n} need a category', streak: '{n}-week streak', start: 'Start check-in', cont: 'Continue', left: '{n} left',
    ok: 'Looks right', chooseFirst: 'Choose a category first', change: 'Change', skip: 'Skip', back: 'Back', close: 'Close', done: 'Done',
    cat: 'Category', auto: 'Automatic', tags: 'Tags', tagOff: 'off', unsorted: 'Not sorted yet', fromRule: 'Category from your merchant rule',
    worth: 'Worth it?', yes: 'Worth it', no: 'Not worth it', of: '{i} of {n}', savedOk: 'Confirmed {m}.', fail: 'Couldn’t save. Your answer is not lost: try again.',
    sumH: 'Week summary', reviewed: 'Reviewed', changed: 'Changed', skipped: 'Skipped', weekSpend: 'Week spend', nSkipped: '{n} skipped',
    reviewSkipped: 'Review skipped', finish: 'Finish check-in', finished: 'Check-in saved. {n}-week streak.', empty: 'Nothing to check this week',
    emptyBody: 'No spending in this week. Your streak is kept.', doneH: 'Checked in for {r}', doneBody: 'Next check-in from {d}.',
    loadFail: 'Couldn’t load this week’s transactions.', loadFailBody: 'Check your connection and try again.', loading: 'Loading your week', again: 'Try again', later: 'Not now',
    counts: 'Reviewed: {a} · Changed: {b} · Skipped: {c}', progress: 'Answered {n} of {t}',
    regretTitle: 'Marked not worth it', regretSub: 'Spending you marked as not worth it in {m}. It is not part of the totals.', total: 'Total',
    purchases: 'Purchases: {n}', regretEmpty: 'Nothing marked not worth it in {m}.', regretEmptyBody: 'Open a transaction and tap “Not worth it” to see it here.',
    regretFail: 'Could not load this list.', uncat: 'Uncategorised', notWorthCount: 'Not worth it',
    noResults: 'No results', clear: 'Clear', open: 'Open list', closeList: 'Close list',
  },
  ar: {
    title: 'المراجعة الأسبوعية', range: '{a} إلى {b}', intro: 'راجع مصروف الأسبوع الماضي. أكّد كل معاملة أو عدّلها أو تخطَّها. كل إجابة تُحفظ فورًا.',
    nTx: '{n} معاملات', nNeed: '{n} تحتاج تصنيفًا', streak: 'سلسلة {n} أسابيع', start: 'ابدأ المراجعة', cont: 'متابعة', left: 'متبقٍ {n}',
    ok: 'صحيح', chooseFirst: 'اختر تصنيفًا أولًا', change: 'تغيير', skip: 'تخطَّ', back: 'رجوع', close: 'إغلاق', done: 'تم',
    cat: 'التصنيف', auto: 'تلقائي', tags: 'الوسوم', tagOff: 'معطّل', unsorted: 'لم تُصنَّف بعد', fromRule: 'التصنيف من قاعدة التاجر',
    worth: 'هل تستحق؟', yes: 'تستحق', no: 'لا تستحق', of: '{i} من {n}', savedOk: 'تم تأكيد {m}.', fail: 'تعذّر الحفظ. إجابتك لم تضع: حاول مرة أخرى.',
    sumH: 'ملخص الأسبوع', reviewed: 'تمت مراجعتها', changed: 'تغيّرت', skipped: 'تم تخطيها', weekSpend: 'مصروف الأسبوع', nSkipped: 'تم تخطي {n}',
    reviewSkipped: 'راجع ما تم تخطيه', finish: 'إنهاء المراجعة', finished: 'تم حفظ المراجعة. سلسلة {n} أسابيع.', empty: 'لا شيء للمراجعة هذا الأسبوع',
    emptyBody: 'لا مصروف في هذا الأسبوع. سلسلتك محفوظة.', doneH: 'تمت المراجعة عن {r}', doneBody: 'المراجعة التالية من {d}.',
    loadFail: 'تعذّر تحميل معاملات هذا الأسبوع.', loadFailBody: 'تحقق من اتصالك وحاول مرة أخرى.', loading: 'جارٍ تحميل أسبوعك', again: 'حاول مرة أخرى', later: 'ليس الآن',
    counts: 'تمت مراجعتها: {a} · تغيّرت: {b} · تم تخطيها: {c}', progress: 'تمت الإجابة على {n} من {t}',
    regretTitle: 'علّمتها «لا تستحق»', regretSub: 'ما علّمته بأنه لا يستحق في {m}. لا يدخل في الإجماليات.', total: 'الإجمالي',
    purchases: 'المشتريات: {n}', regretEmpty: 'لا شيء معلَّم بأنه لا يستحق في {m}.', regretEmptyBody: 'افتح معاملة واضغط «لا تستحق» لتظهر هنا.',
    regretFail: 'تعذّر تحميل هذه القائمة.', uncat: 'بدون تصنيف', notWorthCount: 'لا تستحق',
    noResults: 'لا نتائج', clear: 'مسح', open: 'فتح القائمة', closeList: 'إغلاق القائمة',
  },
});

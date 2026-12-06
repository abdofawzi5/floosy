import { defineStrings } from './useT';

/** Text for ColorField and IconPicker. The screen picks the language with useT and passes the result in. */
export const colorFieldStrings = defineStrings({
  en: {
    legend: 'Colour',
    custom: 'Custom colour',
    hex: 'Hex colour',
    hexHelp: 'A # and six digits, like #3A7BD5.',
    hexError: 'Enter a colour like #3A7BD5: a # and six digits (0 to 9, A to F).',
    pale: 'Pale on the light theme: it may be hard to see. A darker shade works better.',
    dark: 'Very dark on the dark theme: it may be hard to see. A lighter shade works better.',
    close: 'Very close to the colour of {n}. You can still save.',
    also: 'Also used by {n}',
    curated: 'Pick one of 10 preset colours, or Custom for any colour.',
    p0: 'Violet', p1: 'Green', p2: 'Cyan', p3: 'Pink', p4: 'Gold', p5: 'Plum', p6: 'Red', p7: 'Teal', p8: 'Orange', p9: 'Blue',
  },
  ar: {
    legend: 'اللون',
    custom: 'لون مخصص',
    hex: 'اللون بصيغة Hex',
    hexHelp: 'علامة # وستة أرقام، مثل #3A7BD5.',
    hexError: 'أدخل لونًا مثل #3A7BD5: علامة # وستة أرقام (0 إلى 9، A إلى F).',
    pale: 'باهت في المظهر الفاتح وقد يصعب رؤيته. الأفضل درجة أغمق.',
    dark: 'داكن جدًا في المظهر الداكن وقد يصعب رؤيته. الأفضل درجة أفتح.',
    close: 'قريب جدًا من لون {n}. يمكنك الحفظ رغم ذلك.',
    also: 'مستخدم أيضًا في {n}',
    curated: 'اختر أحد 10 ألوان جاهزة، أو «مخصص» لأي لون.',
    p0: 'بنفسجي', p1: 'أخضر', p2: 'سماوي', p3: 'وردي', p4: 'ذهبي', p5: 'برقوقي', p6: 'أحمر', p7: 'تركوازي', p8: 'برتقالي', p9: 'أزرق',
  },
});

export const iconPickerStrings = defineStrings({
  en: {
    title: 'Choose an icon', select: 'Select', search: 'Search icons', help: 'Search uses English words and tags.', clear: 'Clear search', showAll: 'Show all icons', none_: '—',
    suggested: 'Suggested', all: 'All icons', results: 'Results', loading: 'Loading icons…', partial: 'Only the suggested icons are searched until the full library loads.',
    fail: 'Couldn’t load more icons. Check your connection.', retry: 'Retry', none: 'No icons match', noneHelp: 'Try another word, such as food or car.',
    countAll: '{n} icons', countQuery: 'Showing {n} for “{q}”', more: 'Keep typing to narrow the list.', selected: 'Selected: {n}',
    utensils: 'Food', cart: 'Cart', car: 'Car', zap: 'Bills', heart: 'Health', bag: 'Shopping', sub: 'Subscriptions', terminal: 'Terminal', calendar: 'Calendar', gift: 'Gift', home: 'Home', plane: 'Travel', book: 'Education', coffee: 'Coffee', phone: 'Phone', card: 'Card',
  },
  ar: {
    title: 'اختر أيقونة', select: 'اختيار', search: 'بحث في الأيقونات', help: 'يعتمد البحث على كلمات ووسوم إنجليزية.', clear: 'مسح البحث', showAll: 'عرض كل الأيقونات', none_: '—',
    suggested: 'مقترحة', all: 'كل الأيقونات', results: 'النتائج', loading: 'جارٍ تحميل الأيقونات…', partial: 'يشمل البحث الأيقونات المقترحة فقط حتى تكتمل المكتبة.',
    fail: 'تعذّر تحميل المزيد من الأيقونات. تحقق من اتصالك.', retry: 'إعادة المحاولة', none: 'لا توجد أيقونات مطابقة', noneHelp: 'جرّب كلمة أخرى مثل food أو car.',
    countAll: '{n} أيقونة', countQuery: 'عرض {n} لـ «{q}»', more: 'اكتب أكثر لتضييق القائمة.', selected: 'المحددة: {n}',
    utensils: 'طعام', cart: 'عربة', car: 'سيارة', zap: 'فواتير', heart: 'صحة', bag: 'تسوق', sub: 'اشتراكات', terminal: 'طرفية', calendar: 'تقويم', gift: 'هدية', home: 'منزل', plane: 'سفر', book: 'تعليم', coffee: 'قهوة', phone: 'هاتف', card: 'بطاقة',
  },
});

export type ColorFieldKey = keyof typeof colorFieldStrings.en;
export type IconPickerKey = keyof typeof iconPickerStrings.en;

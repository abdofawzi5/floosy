import { db, onAuth, signOut } from './api.js';
import { h, ico, logo } from './dom.js';
import { t, lang, setLang } from './i18n.js';
import { load, isOn } from './data.js';
import { applyTheme, effectiveTheme, setTheme } from './prefs.js';
import { renderLogin } from './login.js';

const T = {
  en: {
    over: 'Overview', tx: 'Transactions', review: 'Review', subs: 'Subscriptions', checkin: 'Check-in', settings: 'Settings', add: 'Add transaction', out: 'Sign out',
    toDark: 'Switch to dark theme', toLight: 'Switch to light theme', langBtn: 'العربية', langAria: 'Switch to Arabic', main: 'Main',
    errTitle: 'Couldn’t load this screen', errBody: 'Check your connection and try again.', retry: 'Try again', loading: 'Loading',
  },
  ar: {
    over: 'نظرة عامة', tx: 'المعاملات', review: 'المراجعة', subs: 'الاشتراكات', checkin: 'المراجعة الأسبوعية', settings: 'الإعدادات', add: 'إضافة معاملة', out: 'تسجيل الخروج',
    toDark: 'التبديل إلى المظهر الداكن', toLight: 'التبديل إلى المظهر الفاتح', langBtn: 'EN', langAria: 'التبديل إلى الإنجليزية', main: 'القائمة الرئيسية',
    errTitle: 'تعذّر تحميل هذه الشاشة', errBody: 'تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.', retry: 'حاول مرة أخرى', loading: 'جارٍ التحميل',
  },
};
const tr = k => t(T, k);

// route -> [icon, string key]
const NAV = { overview: ['over', 'over'], transactions: ['list', 'tx'], review: ['review', 'review'], subscriptions: ['sub', 'subs'], checkin: ['sparkle', 'checkin'], settings: ['sliders', 'settings'] };
const TABS = ['overview', 'transactions', 'review', 'subscriptions'];
const SCREENS = {
  overview: () => import('./screens/overview.js'),
  transactions: () => import('./screens/transactions.js'),
  review: () => import('./screens/review.js'),
  subscriptions: () => import('./screens/subscriptions.js'),
  settings: () => import('./screens/settings.js'),
  checkin: () => import('./screens/checkin.js'),
};
const $ = id => document.getElementById(id);

let session; // undefined until Supabase reports the first state, then a session or null
let reviewCount = 0;
let checkinOn = false; // flag checkin: the nav item exists only when on
let current = 'login';

const parseHash = () => {
  const [name, q = ''] = location.hash.slice(1).split('?');
  return { name, params: Object.fromEntries(new URLSearchParams(q)) };
};
const go = hash => history.replaceState(null, '', hash);
const openCash = () => import('./dialogs/manual-transaction.js').then(m => m.open());

/* ---------- shell ---------- */
function tools() {
  const dark = effectiveTheme() === 'dark';
  return [
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('langAria'), lang: lang() === 'en' ? 'ar' : 'en', on: { click: () => setLang(lang() === 'en' ? 'ar' : 'en') } }, ico('globe'), h('span', { text: tr('langBtn') })),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr(dark ? 'toLight' : 'toDark'), on: { click: () => { setTheme(dark ? 'light' : 'dark'); route(); } } }, ico(dark ? 'sun' : 'moon')),
  ];
}
const wordmark = () => (lang() === 'ar' ? h('span', { lang: 'ar', text: 'فلوسي' }) : h('span', { class: 'lat', text: 'floosy' }));
const navLinks = names => names.map(n => h('a', { href: `#${n}`, 'aria-current': current === n ? 'page' : null },
  ico(NAV[n][0]), h('span', { text: tr(NAV[n][1]) }),
  n === 'review' && reviewCount ? h('span', { class: 'badge', 'aria-label': reviewCount, text: reviewCount }) : null));

function renderShell() {
  $('side').replaceChildren(
    h('a', { class: 'brand', href: '#overview', 'aria-label': 'floosy' }, logo(), wordmark()),
    h('button', { class: 'btn btn-primary block', type: 'button', on: { click: openCash } }, ico('plus'), tr('add')),
    h('nav', { class: 'nav', 'aria-label': tr('main') }, ...navLinks([...TABS, ...(checkinOn ? ['checkin'] : []), 'settings'])),
    h('div', { class: 'foot' }, ...tools(),
      h('button', { class: 'icon-btn nav-btn', type: 'button', on: { click: () => signOut() } }, ico('logout', 'flip'), h('span', { text: tr('out') }))));
  $('top').replaceChildren(
    h('a', { class: 'brand', href: '#overview', 'aria-label': 'floosy' }, logo(), h('span', { class: 'wm' }, wordmark())),
    h('span', { class: 'grow' }),
    h('a', { class: 'icon-btn', href: '#settings', 'aria-label': tr('settings'), 'aria-current': current === 'settings' ? 'page' : null }, ico('sliders')),
    ...tools(),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr('out'), on: { click: () => signOut() } }, ico('logout', 'flip')));
  $('tabs').setAttribute('aria-label', tr('main'));
  $('tabs').replaceChildren(...navLinks(TABS));
  $('fab').replaceChildren(ico('plus'), tr('add'));
}

/* ---------- router ---------- */
async function renderScreen(name, params) {
  const box = h('div'); // a slower, older render writes into a box that is no longer attached
  $('main').replaceChildren(box);
  box.append(h('div', { class: 'stack', role: 'status', 'aria-label': tr('loading') }, h('div', { class: 'skel' }), h('div', { class: 'skel' })));
  try {
    const mod = await SCREENS[name]();
    box.replaceChildren();
    await mod.render(box, params);
  } catch (e) {
    console.error(e);
    box.replaceChildren(h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('div', { class: 'grow' },
      h('h2', { text: tr('errTitle') }), h('p', { text: tr('errBody') }),
      h('div', { class: 'acts' }, h('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => renderScreen(name, params) } }, tr('retry'))))));
  }
}

function route() {
  if (session === undefined) return;
  let { name, params } = parseHash();
  if (!session && name !== 'login') { go('#login'); name = 'login'; }
  if (session && !SCREENS[name]) { go('#overview'); name = 'overview'; }
  const login = name === 'login';
  $('app').hidden = $('tabs').hidden = $('fab').hidden = login;
  $('login-root').hidden = !login;
  const changed = name !== current;
  current = name;
  if (login) return renderLogin($('login-root'), tools);
  renderShell();
  document.title = `floosy · ${tr(NAV[name][1])}`;
  renderScreen(name, params);
  if (changed) $('main').focus({ preventScroll: true });
}

async function refreshBadge() {
  if (!session) return;
  const { count } = await db.from('v_review').select('*', { count: 'exact', head: true });
  const on = await load().then(() => isOn('checkin'), () => false);
  if (((count ?? 0) !== reviewCount || on !== checkinOn) && session) { reviewCount = count ?? 0; checkinOn = on; if (current !== 'login') renderShell(); }
}

/* ---------- wiring ---------- */
applyTheme();
$('fab').addEventListener('click', openCash);
addEventListener('hashchange', route);
addEventListener('floosy:lang', route);
addEventListener('floosy:data-changed', () => { refreshBadge(); route(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', route);
onAuth(s => {
  const changed = session === undefined || !!s !== !!session;
  session = s;
  if (!changed) return; // token refreshes do not re-render
  if (s) refreshBadge(); else reviewCount = 0;
  route();
});

// 188: every screen in SCREENS (web/app.js) must import and render() with a stubbed db and DOM.
// Catches a broken import, a file excluded from the deploy, or a throw on a normal row shape (see 187). Made-up data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// api.js first, before any DOM stub: in a "browser" the Supabase client starts a refresh timer that keeps node alive.
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { db } = await import('../api.js');

// minimal DOM
class Node_ { constructor(){ this.childNodes=[]; this.parentNode=null; } 
  append(...k){ for (let c of k){ if (!(c instanceof Node_)) c=new Text_(String(c)); c.parentNode?.removeChild?.(c); c.parentNode=this; this.childNodes.push(c);} }
  removeChild(c){ const i=this.childNodes.indexOf(c); if(i>=0)this.childNodes.splice(i,1); c.parentNode=null; }
  replaceChildren(...k){ for(const c of this.childNodes)c.parentNode=null; this.childNodes=[]; this.append(...k); }
  remove(){ this.parentNode?.removeChild(this); }
  after(...k){ const p=this.parentNode; if(!p) return; const i=p.childNodes.indexOf(this); const ns=k.map(c=>typeof c==='string'?new Text_(c):c); ns.forEach(c=>{c.parentNode?.removeChild(c); c.parentNode=p;}); p.childNodes.splice(i+1,0,...ns); }
  get textContent(){ return this.childNodes.map(c=>c.textContent).join(''); }
  set textContent(v){ this.replaceChildren(String(v)); }
  get isConnected(){ let n=this; while(n.parentNode) n=n.parentNode; return n===globalThis.document?.body; }
  contains(n){ while(n){ if(n===this) return true; n=n.parentNode;} return false; }
}
class Text_ extends Node_ { constructor(s){ super(); this.data=s; } get textContent(){ return this.data; } set textContent(v){ this.data=v; } }
class El extends Node_ { constructor(tag){ super(); this.tagName=tag.toUpperCase(); this.attrs={}; this.style={ setProperty(){}, removeProperty(){} }; this.dataset={}; this.ls={}; }
  setAttribute(k,v){ this.attrs[k]=String(v); } getAttribute(k){ return this.attrs[k] ?? null; } removeAttribute(k){ delete this.attrs[k]; } hasAttribute(k){ return k in this.attrs; }
  get id(){ return this.attrs.id ?? ''; } set id(v){ this.attrs.id=v; }
  get className(){ return this.attrs.class ?? ''; }
  get classList(){ const el=this; const get=()=>new Set((el.attrs.class??'').split(/\s+/).filter(Boolean)); const set=s=>el.attrs.class=[...s].join(' ');
    return { add:(...c)=>{const s=get(); c.forEach(x=>s.add(x)); set(s);}, remove:(...c)=>{const s=get(); c.forEach(x=>s.delete(x)); set(s);}, toggle:(c,f)=>{const s=get(); (f??!s.has(c))?s.add(c):s.delete(c); set(s);}, contains:c=>get().has(c) }; }
  get hidden(){ return 'hidden' in this.attrs; } set hidden(v){ v? this.attrs.hidden='' : delete this.attrs.hidden; }
  get disabled(){ return 'disabled' in this.attrs; } set disabled(v){ v? this.attrs.disabled='' : delete this.attrs.disabled; }
  addEventListener(t,f){ (this.ls[t]??=[]).push(f); } removeEventListener(){} dispatchEvent(e){ (this.ls[e.type]??[]).forEach(f=>f(e)); return true; }
  focus(){} showPopover(){} hidePopover(){} scrollIntoView(){} getBoundingClientRect(){ return {left:0,right:0,top:0,bottom:0,width:0,height:0}; }
  *walk(){ for(const c of this.childNodes) if(c instanceof El){ yield c; yield* c.walk(); } }
  querySelectorAll(sel){ const cls=sel.startsWith('.')?sel.slice(1):null; return [...this.walk()].filter(e=> cls? e.classList.contains(cls) : e.tagName===sel.toUpperCase()); }
  querySelector(sel){ return this.querySelectorAll(sel)[0] ?? null; }
}
const body = new El('body');
globalThis.document = { body, documentElement: new El('html'), createElement: t=>new El(t), createElementNS: (_,t)=>new El(t), createTextNode: s=>new Text_(s),
  getElementById: id=>[...body.walk()].find(e=>e.id===id)??null, addEventListener(){}, removeEventListener(){} };
const store = {}; globalThis.localStorage = { getItem:k=>store[k]??null, setItem:(k,v)=>store[k]=v, removeItem:k=>delete store[k] };
globalThis.addEventListener = ()=>{}; globalThis.removeEventListener = ()=>{};
globalThis.window = globalThis; globalThis.matchMedia = ()=>({ matches:false, addEventListener(){} });
globalThis.location = { hash:'#overview', origin:'http://x' };
globalThis.history = { replaceState() {} }; globalThis.Event = globalThis.Event ?? class {}; globalThis.dispatchEvent = () => {};
globalThis.innerWidth=1200; globalThis.innerHeight=800;


const ROWS = {
  categories: [{ id: 'food', name: 'Food', name_ar: 'طعام', type: 'expense', color: 1, icon: 'food' }], tags: [], accounts: [{ id: 'a1', label: 'Card' }],
  settings: { default_currency: 'EGP', features: { checkin: true } }, v_month_rates: [{ month: '2026-11', egp_per_usd: 50, estimated: false, rate_month: '2026-11' }, { month: '2026-10', egp_per_usd: 49, estimated: true, rate_month: '2026-09' }, { month: '2026-09', egp_per_usd: null, estimated: false, rate_month: null }], merchants: [{ id: 'SHOP X', display_name: 'Shop' }],
  v_monthly_totals: [{ month: '2026-11', tx_count: 3, spent_egp: 300, card_egp: 300, fees_egp: 12, fee_count: 2 }],
  v_spending: [{ occurred_at: '2026-11-03T10:00:00Z', spend_amount: 100, currency: 'EGP', category_id: 'food' }],
  v_monthly_summary: [],
  v_review: [{ merchant_id: 'SHOP X', tx_count: 3, total_egp: 250, last_seen: '2026-11-03T10:00:00Z', example_sms: 'Made-up card message' },
    { merchant_id: 'SHOP Y', tx_count: 1, total_egp: 40, last_seen: '2026-11-02T10:00:00Z', example_sms: null }],
  fx_rates: [{ month: '2026-11-01', source: 'manual' }], category_tags: [], monthly_letters: [], v_monthly_regret: [{ category_id: 'food', regret_egp: 80, tx_count: 2 }],
  // migration 020 columns: edited, bank_values, hidden
  v_transactions: [
    { id: 1, source: 'sms', kind: 'charge', occurred_at: '2026-11-03T10:00:00Z', amount: 100, currency: 'EGP', amount_egp: 100, spend_amount: 100, merchant_id: 'SHOP X', account_id: 'a1', category_id: 'food', tag_ids: [], edited: true, bank_values: { amount: 90 }, hidden: false, description: null },
    { id: 2, source: 'manual', kind: 'charge', occurred_at: '2026-11-04T10:00:00Z', amount: 50, currency: 'EGP', amount_egp: 50, spend_amount: 50, merchant_id: null, account_id: null, category_id: null, tag_ids: [], edited: false, bank_values: null, hidden: true, description: 'cash' },
  ],
};
// any table, any filter chain: awaiting it yields the table's rows
db.from = table => {
  const res = { data: ROWS[table] ?? [], error: null, count: (ROWS[table] ?? []).length };
  const q = new Proxy({}, { get: (_, k) => (k === 'then' ? (ok, bad) => Promise.resolve(res).then(ok, bad) : () => q) });
  return q;
};

const SCREENS = [...readFileSync(`${WEB}/app.js`, 'utf8').matchAll(/^\s+(\w+): \(\) => import\('\.\/screens\/([\w-]+)\.js'\)/gm)].map(m => m[2]);

test('SCREENS was parsed', () => assert.ok(SCREENS.length >= 6, SCREENS.join()));

for (const s of SCREENS) {
  test(`screen ${s} renders without throwing`, async () => {
    const box = new El('main');
    body.replaceChildren(box);
    const m = await import(`../screens/${s}.js`);
    await m.render(box, {});
    await new Promise(r => setTimeout(r, 50));
    assert.ok(box.childNodes.length > 0, 'rendered nothing');
    assert.equal(box.querySelector('.notice'), null, `error state: ${box.textContent.slice(0, 200)}`);
  });
}

// Every file a screen reaches through imports must be deployed: not under tests/, not *.check.mjs (web/.vercelignore).
const ignore = readFileSync(`${WEB}/.vercelignore`, 'utf8').split('\n').map(l => l.trim()).filter(Boolean);
const ignored = rel => ignore.some(p => (p.endsWith('/') ? rel.startsWith(p) : new RegExp(`^${p.replace(/\./g, '\\.').replace(/\*/g, '[^/]*')}$`).test(rel.split('/').pop())));
test('all runtime imports are deployed files', () => {
  const seen = new Set();
  const walk = file => {
    if (seen.has(file)) return; seen.add(file);
    const rel = relative(WEB, file);
    assert.ok(existsSync(file), `missing file: ${rel}`);
    assert.ok(!ignored(rel), `imported file is excluded by .vercelignore: ${rel}`);
    for (const m of readFileSync(file, 'utf8').replace(/\/\/.*$/gm, '').matchAll(/(?:from\s+|import\()\s*'(\.[^']+)'/g)) walk(resolve(dirname(file), m[1]));
  };
  for (const f of ['app.js', ...SCREENS.map(s => `screens/${s}.js`)]) walk(`${WEB}/${f}`);
  assert.ok(seen.size > 20);
});

// ---- 221: parts the SCREENS loop does not reach: Settings tabs, insight cards, Review rows ----
const mount = async (mod, ...args) => {
  const box = new El('main'); body.replaceChildren(box);
  const out = await (await import(mod)).render(...(args.length ? args : [box]));
  await new Promise(r => setTimeout(r, 50));
  return { box, out };
};
const ctx = { isCur: true, today: '2026-11-20', month: '2026-11', dim: 30, M: v => new El('span'), rows: ROWS.v_spending, categories: [{ id: 'food', name: 'Food', name_ar: 'طعام', icon: 'food', color: 1, monthly_budget_egp: 3000 }] };
const noErr = box => assert.equal(box.querySelector('.notice.error') ?? box.querySelector('.state-error'), null, box.textContent.slice(0, 200));

for (const tab of ['view', 'categories', 'tags', 'rates', 'features']) {
  test(`settings tab ${tab} renders`, async () => {
    const { box } = await mount(`../screens/settings-${tab}.js`);
    assert.ok(box.childNodes.length > 0, 'rendered nothing'); noErr(box);
  });
}
test('settings view: currency combobox is present', async () => {
  const { box } = await mount('../screens/settings-view.js');
  assert.ok(box.querySelector('button') && box.textContent.includes('EGP'), box.textContent);
});
test('settings categories: lists a category row', async () => {
  const { box } = await mount('../screens/settings-categories.js');
  assert.ok(box.textContent.includes('Food'), box.textContent.slice(0, 200));
});
test('settings rates: shows a table', async () => {
  const { box } = await mount('../screens/settings-rates.js');
  assert.ok(box.querySelector('table'), 'no rates table');
  assert.equal(box.querySelectorAll('tr').length >= 4, true, 'one row per month plus header');
});
test('settings host mounts the tab strip', async () => {
  const { box } = await mount('../screens/settings.js');
  assert.ok(box.querySelector('h1') && box.querySelectorAll('button').length >= 5);
});

const CARDS = { 'cash-check': ctx, fees: ctx, heatmap: ctx, 'left-today': ctx, letter: ctx, regret: ctx, 'usd-view': undefined };
for (const [name, c] of Object.entries(CARDS)) {
  test(`insight card ${name} renders a card`, async () => {
    const { out } = await mount(`../screens/${name}.js`, ...(c ? [c] : []));
    assert.ok(out && out.childNodes.length > 0, 'returned nothing');
    assert.equal(out.querySelector('.notice.error'), null, out.textContent.slice(0, 200));
  });
}
test('insight card left-today returns null for a past month', async () => {
  const { out } = await mount('../screens/left-today.js', { ...ctx, isCur: false });
  assert.equal(out, null);
});
test('insight card heatmap handles an empty month', async () => {
  const { out } = await mount('../screens/heatmap.js', { ...ctx, rows: [] });
  assert.ok(out.textContent.length > 0);
});
test('insight card regret shows the category', async () => {
  const { out } = await mount('../screens/regret.js', ctx);
  assert.ok(out.textContent.includes('Food'), out.textContent);
});

test('review: renders a row per merchant with assign buttons and checkboxes', async () => {
  const { box } = await mount('../screens/review.js');
  assert.equal(box.querySelectorAll('.rv-row').length, 2, box.textContent.slice(0, 200));
  assert.ok(box.textContent.includes('SHOP Y'));
  assert.equal(box.querySelectorAll('.rv-go').length, 2);
  assert.equal(box.querySelectorAll('.rv-row').flatMap(r => r.querySelectorAll('input')).filter(i => i.getAttribute('type') === 'checkbox').length, 2);
});
test('review: Assign without a category warns and does not write', async () => {
  let wrote = false; const from = db.from;
  db.from = t => { const q = from(t); return t === 'merchants' ? (wrote = true, q) : q; };
  try {
    const { box } = await mount('../screens/review.js');
    const warn = box.querySelector('.rv-warn'); assert.ok(warn.hidden);
    box.querySelector('.rv-go').dispatchEvent({ type: 'click' });
    assert.ok(!warn.hidden, 'warning not shown');
    assert.equal(wrote, false);
  } finally { db.from = from; }
});
test('review: ticking a row shows the bulk bar', async () => {
  const { box } = await mount('../screens/review.js');
  const cb = box.querySelector('.rv-row').querySelector('input');
  cb.checked = true; cb.dispatchEvent({ type: 'change', target: cb });
  assert.ok(/1 selected/.test(box.textContent), box.textContent.slice(0, 300));
});
test('review: empty list shows the caught-up state', async () => {
  const saved = ROWS.v_review; ROWS.v_review = [];
  try { const { box } = await mount('../screens/review.js'); assert.ok(box.textContent.includes('All caught up'), box.textContent); }
  finally { ROWS.v_review = saved; }
});

// ---- 228: smart-data picks (225 suggestion line, 226 unusual lines, 227 forecast panel) ----
const withRows = async (patch, fn) => {
  const saved = Object.fromEntries(Object.keys(patch).map(k => [k, ROWS[k]])); Object.assign(ROWS, patch); invalidate(); // data.js caches lookups
  try { return await fn(); } finally { Object.assign(ROWS, saved); invalidate(); }
};
const { cairoToday, prevMonth } = await import('../format.js');
const { invalidate } = await import('../data.js');
const NOW = cairoToday().slice(0, 7), PAST = prevMonth(NOW);
const mt = month => [{ month, tx_count: 3, spent_egp: 300, card_egp: 300, fees_egp: 0, fee_count: 0 }];
const sp = (month, amt, category_id = 'food') => ({ occurred_at: `${month}-10T10:00:00Z`, spend_amount: amt, currency: 'EGP', category_id });
// closed month PAST: 3 earlier months at 1000, PAST at 3000 -> one "was higher than usual" line
const hist = [sp(PAST, 3000), sp(prevMonth(PAST), 1000), sp(prevMonth(prevMonth(PAST)), 1000), sp(prevMonth(prevMonth(prevMonth(PAST))), 1000)];
const feat = on => ({ default_currency: 'EGP', features: { checkin: true, unusual_spend: on } });

for (const [on, expect] of [[true, true], [false, false]]) {
  test(`overview: unusual line with flag ${on ? 'on' : 'off'}`, async () => {
    await withRows({ v_monthly_totals: mt(PAST), v_spending: hist, settings: feat(on) }, async () => {
      let reads = 0; const from = db.from; db.from = t => (t === 'v_spending' && reads++, from(t));
      try {
        const { box } = await mount('../screens/overview.js'); await new Promise(r => setTimeout(r, 50));
        const txt = box.textContent;
        assert.equal(txt.includes('Food was higher than usual'), expect, txt.slice(0, 400));
        if (expect) assert.ok(txt.includes('usually about'), txt.slice(0, 400));
        assert.equal(reads, expect ? 2 : 1, 'history read only when the flag is on');
      } finally { db.from = from; }
    });
  });
}
test('overview: unusual line with no history shows nothing and no error', async () => {
  await withRows({ v_monthly_totals: mt(PAST), v_spending: [sp(PAST, 3000)], settings: feat(true) }, async () => {
    const { box } = await mount('../screens/overview.js');
    assert.ok(!box.textContent.includes('higher than usual')); noErr(box);
  });
});
test('overview: a failing history read leaves the lines out, Overview still renders', async () => {
  await withRows({ v_monthly_totals: mt(PAST), v_spending: hist, settings: feat(true) }, async () => {
    const from = db.from; let n = 0;
    db.from = t => { const q = from(t); if (t !== 'v_spending' || ++n > 1) return q; const dead = new Proxy({}, { get: (_, k) => (k === 'then' ? (ok, bad) => Promise.reject(new Error('x')).then(ok, bad) : () => dead) }); return dead; };
    try { const { box } = await mount('../screens/overview.js'); assert.ok(box.textContent.includes('Spent'), box.textContent.slice(0, 200)); assert.ok(!box.textContent.includes('higher than usual')); }
    finally { db.from = from; }
  });
});
test('overview: closed month has no forecast disclosure', async () => {
  await withRows({ v_monthly_totals: mt(PAST), v_spending: hist }, async () => {
    const { box } = await mount('../screens/overview.js');
    assert.ok(box.textContent.includes('Month closed'));
    assert.ok(!box.textContent.includes('How is this worked out?'));
  });
});
test('overview: current month shows "On pace" and the forecast panel table', async () => {
  await withRows({ v_monthly_totals: mt(NOW), v_spending: [sp(NOW, 100)] }, async () => {
    const { box } = await mount('../screens/overview.js'); const t = box.textContent;
    assert.ok(t.includes('On pace for'), t.slice(0, 300));
    assert.ok(t.includes('How is this worked out?'));
    for (const w of ['How the forecast is worked out', 'Spent so far', 'Still to come', 'days left', 'Forecast', 'leaves out subscriptions and installments']) assert.ok(t.includes(w), w);
    assert.ok(box.querySelectorAll('table').length >= 1);
  });
});

test('review: suggestion line names the like merchant; none for a merchant without a match', async () => {
  const cat = { id: 'groc', name: 'Groceries', name_ar: 'بقالة', type: 'expense', color: 1, icon: 'food' };
  await withRows({ categories: [...ROWS.categories, cat],
    merchants: [{ id: 'FRESHMART 0112', display_name: 'FRESHMART 0112', category_id: 'groc' }, { id: 'FRESHMART 0231', display_name: 'FRESHMART 0231', category_id: 'uncategorised' }, { id: 'SHOP Y', display_name: 'Shop Y', category_id: 'uncategorised' }],
    v_review: [{ merchant_id: 'FRESHMART 0231', tx_count: 1, total_egp: 10, last_seen: '2026-11-03T10:00:00Z', example_sms: null }, { merchant_id: 'SHOP Y', tx_count: 1, total_egp: 40, last_seen: '2026-11-02T10:00:00Z', example_sms: null }] }, async () => {
    const { box } = await mount('../screens/review.js');
    const sug = box.querySelectorAll('.rv-sug');
    assert.equal(sug.length, 1, box.textContent.slice(0, 300));
    assert.ok(sug[0].textContent.includes('Suggested: like FRESHMART 0112'), sug[0].textContent);
    assert.equal(sug[0].querySelector('bdi').textContent, 'FRESHMART 0112');
    assert.ok(box.querySelector('.rv-row').textContent.includes('Groceries'), 'picker preselects the suggestion');
    assert.ok(!box.querySelectorAll('.rv-row')[1].textContent.includes('Suggested'));
  });
});
test('review: a suggestion from a disabled category is not shown', async () => {
  await withRows({ categories: [...ROWS.categories, { id: 'old', name: 'Old', type: 'expense', disabled: true }],
    merchants: [{ id: 'FRESHMART 0112', display_name: 'FRESHMART 0112', category_id: 'old' }],
    v_review: [{ merchant_id: 'FRESHMART 0231', tx_count: 1, total_egp: 10, last_seen: '2026-11-03T10:00:00Z', example_sms: null }] }, async () => {
    const { box } = await mount('../screens/review.js');
    assert.equal(box.querySelectorAll('.rv-sug').length, 0);
  });
});
test('review: Assign with a suggestion writes (picker holds the suggested category)', async () => {
  const cat = { id: 'groc', name: 'Groceries', name_ar: 'بقالة', type: 'expense', color: 1, icon: 'food' };
  await withRows({ categories: [...ROWS.categories, cat], merchants: [{ id: 'FRESHMART 0112', display_name: 'F', category_id: 'groc' }],
    v_review: [{ merchant_id: 'FRESHMART 0231', tx_count: 1, total_egp: 10, last_seen: '2026-11-03T10:00:00Z', example_sms: null }] }, async () => {
    let wrote = false; const from = db.from, st = globalThis.setTimeout; db.from = t => { if (t === 'merchants') wrote = true; return from(t); };
    globalThis.setTimeout = (f, ms, ...a) => { const t = st(f, ms, ...a); if (ms >= 6000) t.unref(); return t; }; // the 6 s toast timer must not hold node open
    try {
      const { box } = await mount('../screens/review.js');
      wrote = false; const toastEl = new El('div'); toastEl.id = 'toast'; body.append(toastEl);
      box.querySelector('.rv-go').dispatchEvent({ type: 'click' });
      await new Promise(r => setTimeout(r, 50));
      assert.equal(wrote, true, 'assign wrote the suggested category');
      assert.ok(toastEl.textContent.includes('assigned to Groceries'), toastEl.textContent);
    } finally { db.from = from; globalThis.setTimeout = st; }
  });
});

// no inline style attributes, no innerHTML with data in any screen/dialog/shared file
import { readdirSync } from 'node:fs';
const SRC = [...['screens', 'dialogs'].flatMap(d => readdirSync(`${WEB}/${d}`).filter(f => f.endsWith('.js')).map(f => `${d}/${f}`)), 'ui.js', 'app.js', 'login.js', 'combobox.js', 'tabs.js'].filter(f => existsSync(`${WEB}/${f}`));
test('no inline style attributes or innerHTML in UI source', () => {
  const bad = [];
  for (const f of SRC) readFileSync(`${WEB}/${f}`, 'utf8').split('\n').forEach((l, i) => {
    const code = l.replace(/\/\/.*$/, '');
    if (/\binnerHTML\b|insertAdjacentHTML|outerHTML/.test(code)) bad.push(`${f}:${i + 1} innerHTML`);
    if (/\bstyle\s*:\s*['"`{]|setAttribute\(\s*['"]style['"]|\bstyle=/.test(code)) bad.push(`${f}:${i + 1} inline style`);
  });
  assert.deepEqual(bad, []);
});

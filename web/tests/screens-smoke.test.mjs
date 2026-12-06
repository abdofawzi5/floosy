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
  prepend(...k){ const old=this.childNodes; this.replaceChildren(...k, ...old); }
  remove(){ this.parentNode?.removeChild(this); }
  after(...k){ const p=this.parentNode; if(!p) return; const i=p.childNodes.indexOf(this); const ns=k.map(c=>typeof c==='string'?new Text_(c):c); ns.forEach(c=>{c.parentNode?.removeChild(c); c.parentNode=p;}); p.childNodes.splice(i+1,0,...ns); }
  get lastChild(){ return this.childNodes[this.childNodes.length-1] ?? null; }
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
  querySelectorAll(sel){ const at=sel.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/); if(at) return [...this.walk()].filter(e=> at[2]===undefined? at[1] in e.attrs : e.attrs[at[1]]===at[2]);
    const cls=sel.startsWith('.')?sel.slice(1):null; return [...this.walk()].filter(e=> cls? e.classList.contains(cls) : e.tagName===sel.toUpperCase()); }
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
  categories: [{ id: 'food', name: 'Food', name_ar: 'طعام', type: 'expense', color: 1, icon: 'food' }], tags: [], accounts: [{ id: 'a1', label: 'Card' }, { id: 'cash', label: null }],
  settings: { default_currency: 'EGP', features: { checkin: true } }, v_month_rates: [{ month: '2026-11', egp_per_usd: 50, estimated: false, rate_month: '2026-11' }, { month: '2026-10', egp_per_usd: 49, estimated: true, rate_month: '2026-09' }, { month: '2026-09', egp_per_usd: null, estimated: false, rate_month: null }], merchants: [{ id: 'SHOP X', display_name: 'Shop' }], v_accounts: [{ id: 'CIB:4017', bank: 'CIB', type: 'card', label: 'Salary', tag_ids: [], tx_count: 2, spent_egp: 120, last_seen: '2026-11-03' }, { id: 'cash', bank: 'cash', type: 'cash', label: null, tag_ids: [], tx_count: 0, spent_egp: 0, last_seen: null }], v_merchants: [{ id: 'SHOP X', display_name: 'Shop', category_id: 'food', logo_data: null, tx_count: 3, spent_egp: 250, last_seen: '2026-11-03' }, { id: 'GONE Y', display_name: null, category_id: 'uncategorised', logo_data: null, tx_count: 0, spent_egp: 0, last_seen: null }],
  v_monthly_totals: [{ month: '2026-11', tx_count: 3, spent_egp: 300, card_egp: 300, fees_egp: 12, fee_count: 2 }],
  v_spending: [{ occurred_at: '2026-11-03T10:00:00Z', spend_amount: 100, currency: 'EGP', category_id: 'food' }],
  v_monthly_summary: [],
  v_review: [{ merchant_id: 'SHOP X', tx_count: 3, total_egp: 250, last_seen: '2026-11-03T10:00:00Z', example_sms: 'Made-up card message' },
    { merchant_id: 'SHOP Y', tx_count: 1, total_egp: 40, last_seen: '2026-11-02T10:00:00Z', example_sms: null }],
  fx_rates: [{ month: '2026-11-01', source: 'manual' }], category_tags: [], monthly_letters: [], v_monthly_regret: [{ category_id: 'food', regret_egp: 80, tx_count: 2 }],
  // migration 020 columns: edited, bank_values, hidden
  v_transactions: [
    { id: 1, source: 'sms', kind: 'charge', occurred_at: '2026-11-03T10:00:00Z', amount: 100, currency: 'EGP', amount_egp: 100, spend_amount: 100, merchant_id: 'SHOP X', account_id: 'a1', category_id: 'food', tag_ids: [], edited: true, bank_values: { amount: 90 }, hidden: false, description: null },
    { id: 2, source: 'manual', kind: 'charge', occurred_at: '2026-11-04T10:00:00Z', amount: 50, currency: 'EGP', amount_egp: 50, spend_amount: 50, merchant_id: null, account_id: 'cash', category_id: null, tag_ids: [], edited: false, bank_values: null, hidden: true, description: 'cash' },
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
test('review: empty list shows the nothing-missing state', async () => {
  const saved = ROWS.v_review; ROWS.v_review = [];
  try { const { box } = await mount('../screens/review.js'); assert.ok(box.textContent.includes('Nothing is missing'), box.textContent); }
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

// ---- 314: Overview KPI row and tag card (made-up data) ----
const links = box => [...box.walk()].filter(e => e.tagName === 'A').map(e => e.attrs.href);
const mtFull = (month, o = {}) => ({ month, tx_count: 7, spent_egp: 400, card_egp: 400, fees_egp: 0, fee_count: 0, ...o });
const tx = (tag_ids, spend_amount = 100, category_id = 'food') => ({ spend_amount, category_id, tag_ids });
const TAGS = [{ id: 't1', name: 'Work', name_ar: 'عمل', color: 1, disabled: false }, { id: 't2', name: 'Trip', name_ar: 'رحلة', color: 2, disabled: false }];
const KPI_LABELS = ['Salary', 'Average per day', 'Transactions', 'Subscriptions and instalments'];

test('overview: KPI row shows four cards with made-up totals', async () => {
  await withRows({ v_monthly_totals: [mtFull(NOW)], v_spending: [sp(NOW, 100)] }, async () => {
    const { box } = await mount('../screens/overview.js');
    const row = box.querySelector('.kpi-row'); assert.ok(row, box.textContent.slice(0, 300));
    for (const l of KPI_LABELS) assert.ok(row.textContent.includes(l), l);
    assert.ok(row.textContent.includes('7'), 'tx count'); // tx_count 7
    assert.ok(links(row).includes(`#transactions?month=${NOW}`) && links(row).includes('#subscriptions'));
    noErr(box);
  });
});
test('overview: KPI row renders salary, average per day and subscriptions+instalments values', async () => {
  const dim = new Date(Date.UTC(+PAST.slice(0, 4), +PAST.slice(5), 0)).getUTCDate(); // closed month: average = spent / days in month
  const row = mtFull(PAST, { spent_egp: dim * 100, salary_egp: 12345, subscriptions_egp: 250, installments_egp: 150 });
  await withRows({ v_monthly_totals: [row], v_spending: [sp(PAST, 100)] }, async () => {
    const { box } = await mount('../screens/overview.js');
    const cards = [...box.querySelector('.kpi-row').childNodes].map(c => c.textContent);
    const of = l => cards.find(t => t.includes(l)) ?? '';
    assert.ok(of('Salary').includes('12,345.00'), of('Salary'));
    assert.ok(of('Average per day').includes('100.00'), of('Average per day'));
    assert.ok(of('Subscriptions and instalments').includes('400.00'), of('Subscriptions and instalments'));
    noErr(box);
  });
});
test('overview: tag card lists a disabled tag with the Disabled chip', async () => {
  const off = [{ ...TAGS[0], disabled: true }, TAGS[1]];
  await withRows({ tags: off, v_monthly_totals: [mtFull(NOW)], v_spending: [sp(NOW, 100)], v_transactions: [tx(['t1'], 100), tx(['t2'], 40)] }, async () => {
    const { box } = await mount('../screens/overview.js');
    const btn = [...box.walk()].find(e => e.tagName === 'BUTTON' && (e.attrs['aria-label'] || '').startsWith('Work'));
    assert.ok(btn, 'disabled tag still listed'); assert.ok(btn.textContent.includes('Disabled'), btn.textContent);
    const trip = [...box.walk()].find(e => e.tagName === 'BUTTON' && (e.attrs['aria-label'] || '').startsWith('Trip'));
    assert.ok(trip && !trip.textContent.includes('Disabled'), 'enabled tag has no chip');
    noErr(box);
  });
});
for (const [name, pages, ranges] of [['full first page fetches a second', [1000, 3], [0, 1000]], ['short first page stops', [3], [0]]]) {
  test(`overview: tag read paging, ${name}`, async () => {
    await withRows({ tags: TAGS, v_monthly_totals: [mtFull(NOW)], v_spending: [sp(NOW, 100)] }, async () => {
      const from = db.from, seen = []; let page = 0;
      db.from = t => {
        const q = from(t); if (t !== 'v_transactions') return q;
        return new Proxy(q, { get: (o, k) => (k === 'select' ? (cols, ...a) => {
          if (!String(cols).includes('tag_ids')) return o.select(cols, ...a);
          const res = { data: Array.from({ length: pages[page++] ?? 0 }, () => tx(['t1'], 1)), error: null };
          const c = new Proxy({}, { get: (_, m) => (m === 'then' ? (ok, bad) => Promise.resolve(res).then(ok, bad) : m === 'range' ? lo => { seen.push(lo); return c; } : () => c) });
          return c;
        } : o[k]) });
      };
      try {
        const { box } = await mount('../screens/overview.js');
        assert.deepEqual(seen, ranges);
        assert.ok(box.textContent.includes(String(pages.reduce((a, b) => a + b))), 'all pages counted'); noErr(box);
      } finally { db.from = from; }
    });
  });
}
test('overview: KPI row with no previous month has no vs-chip and no error', async () => {
  await withRows({ v_monthly_totals: [mtFull(NOW)], v_spending: [sp(NOW, 100)] }, async () => {
    const { box } = await mount('../screens/overview.js');
    const row = box.querySelector('.kpi-row'); assert.ok(row);
    assert.ok(!/more than|less than|Same as/.test(row.textContent), row.textContent);
    noErr(box);
  });
});
test('overview: tag card counts a two-tag row under both tags and links to the drill', async () => {
  await withRows({ tags: TAGS, v_monthly_totals: [mtFull(NOW)], v_spending: [sp(NOW, 100)], v_transactions: [tx(['t1', 't2'], 100), tx(['t1'], 40)] }, async () => {
    const { box } = await mount('../screens/overview.js');
    const t = box.textContent;
    assert.ok(t.includes('Spending by tag'), t.slice(0, 300));
    assert.ok(t.includes('Work') && t.includes('Trip'));
    assert.ok(t.includes('2 transactions') && t.includes('1 transaction'), 'Work counts 2, Trip 1');
    assert.ok(t.includes('counts under both'));
    const btn = [...box.walk()].find(e => e.tagName === 'BUTTON' && (e.attrs['aria-label'] || '').startsWith('Work'));
    assert.ok(btn, 'Work row is a button'); location.hash = '#overview'; press(btn);
    assert.equal(location.hash, `#transactions?tag=t1&month=${NOW}`);
    location.hash = '#overview';
  });
});
test('overview: tag card shows the empty state with a Manage tags link when no row has a tag', async () => {
  await withRows({ tags: TAGS, v_monthly_totals: [mtFull(NOW)], v_spending: [sp(NOW, 100)], v_transactions: [tx([], 100)] }, async () => {
    const { box } = await mount('../screens/overview.js');
    assert.ok(box.textContent.includes('No tags used this month'), box.textContent.slice(0, 300));
    assert.ok(links(box).includes('#settings?tab=tags'));
    noErr(box);
  });
});
test('overview: a failing tag read hides the tag card, Overview and KPI row still render', async () => {
  await withRows({ tags: TAGS, v_monthly_totals: [mtFull(NOW)], v_spending: [sp(NOW, 100)], v_transactions: [tx(['t1'])] }, async () => {
    const from = db.from;
    db.from = t => {
      const q = from(t); if (t !== 'v_transactions') return q;
      const dead = new Proxy({}, { get: (_, k) => (k === 'then' ? (ok, bad) => Promise.reject(new Error('x')).then(ok, bad) : () => dead) });
      return new Proxy(q, { get: (o, k) => (k === 'select' ? (cols, ...a) => (String(cols).includes('tag_ids') ? dead : o.select(cols, ...a)) : o[k]) });
    };
    try {
      const { box } = await mount('../screens/overview.js');
      assert.ok(box.textContent.includes('Spent'), box.textContent.slice(0, 200));
      assert.ok(!box.textContent.includes('Spending by tag'));
      assert.ok(box.querySelector('.kpi-row')); noErr(box);
    } finally { db.from = from; }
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

test('review: a link with no website and no cycle gets its own cards; empty review alone no longer means all done', async () => {
  await withRows({ v_review: [], subscription_links: [{ id: 1, name: 'Tunely Music', merchant_id: null, amount: 60, currency: 'EGP', cycle: null, app_domain: null }] }, async () => {
    const { box } = await mount('../screens/review.js');
    const t = box.textContent;
    assert.ok(t.includes('Needs a website') && t.includes('Tunely Music'), t.slice(0, 300));
    assert.ok(!t.includes('Nothing is missing'));
  });
});

test('review: case A has an "Ask one by one" button', async () => {
  const { box } = await mount('../screens/review.js');
  assert.ok(box.textContent.includes('Ask one by one'));
});

// ---- 241: Last paid, charges dialog filters, ask-one dialog ----
const sb = (m, extra = {}) => ({ id: m, merchant_id: m, currency: 'EGP', amount: 50, cycle: 'Monthly', status: 'Probably stopped', next_renewal: '2030-01-05', last_charge: null, ...extra });
test('subscriptions: a stopped row shows Last paid with a date; no last_charge shows none', async () => {
  await withRows({ subscription_links: [], merchants: [{ id: 'STOPA', display_name: 'Stopa' }, { id: 'STOPB', display_name: 'Stopb' }, { id: 'LIVEC', display_name: 'Livec' }],
    subscriptions: [sb('STOPA', { last_charge: '2026-03-15' }), sb('STOPB'), sb('LIVEC', { status: 'Active', last_charge: '2026-11-01' })] }, async () => {
    const { box } = await mount('../screens/subscriptions.js');
    const lines = box.querySelectorAll('span').filter(e => e.classList.contains('ln')).map(e => e.textContent);
    assert.equal(lines.filter(l => l.includes('Last paid')).length, 1, lines.join(' | '));
    assert.ok(lines.some(l => l.includes('Last paid') && l.includes('2026')), lines.join(' | '));
    assert.ok(lines.some(l => l.includes('Renews')), 'stopped row without last_charge and live row keep the renew text');
  });
});

test('review: shared App Store link shows in Needs a website once per link', async () => {
  await withRows({ v_review: [], subscriptions: [], v_transactions: [], subscription_links: [
    { id: 1, name: 'Tunely Music', merchant_id: 'APPSTORE', amount: 60, currency: 'EGP', cycle: 'Monthly', app_domain: null },
    { id: 2, name: 'Pixelio Pro', merchant_id: 'APPSTORE', amount: 90, currency: 'EGP', cycle: 'Monthly', app_domain: null }] }, async () => {
    const { box } = await mount('../screens/review.js'); const t = box.textContent;
    assert.equal(t.split('Tunely Music').length - 1, 1, t.slice(0, 400)); assert.equal(t.split('Pixelio Pro').length - 1, 1);
  });
});

// A dialog host the dialogs can use: #dlg with showModal/close.
const mkDlg = () => { const d = new El('dialog'); d.id = 'dlg'; d.open = false; d.showModal = () => { d.open = true; }; d.close = () => { d.open = false; }; body.replaceChildren(d); return d; };
const press = (el, ev = 'click') => el.dispatchEvent({ type: ev, target: el, preventDefault() {} });
const buttons = d => [...d.walk()].filter(e => e.tagName === 'BUTTON');

test('charges dialog filter: plain merchant has no amount filter, shared merchant filters by amount', async () => {
  const calls = [];
  const orig = db.from;
  db.from = table => { const q = new Proxy({}, { get: (_, k) => k === 'then' ? (ok, bad) => Promise.resolve({ data: [], error: null, count: 0 }).then(ok, bad) : (...a) => { if (table === 'v_transactions') calls.push([k, ...a]); return q; } }); return q; };
  try {
    const { open } = await import('../dialogs/subscription-charges.js');
    for (const shared of [false, true]) {
      calls.length = 0; mkDlg(); open({ merchantId: 'SHOP X', currency: 'EGP', amount: 77, shared, name: 'Shop' });
      await new Promise(r => setTimeout(r, 50));
      assert.ok(calls.some(c => c[0] === 'eq' && c[1] === 'merchant_id' && c[2] === 'SHOP X'));
      assert.ok(calls.some(c => c[0] === 'in' && c[2].includes('declined')));
      assert.equal(calls.some(c => c[0] === 'eq' && c[1] === 'amount' && c[2] === 77), shared, `shared=${shared}`);
    }
  } finally { db.from = orig; }
});

test('charges dialog lists rows with dates and notes declined are not counted', async () => {
  await withRows({ v_transactions: [
    { id: 1, kind: 'charge', occurred_at: '2026-11-03T10:00:00Z', amount: 50, currency: 'EGP', amount_egp: 50, merchant_id: 'SHOP X', account_id: 'a1', category_id: 'food', tag_ids: [] },
    { id: 2, kind: 'declined', occurred_at: '2026-11-04T10:00:00Z', amount: 50, currency: 'EGP', merchant_id: 'SHOP X', account_id: 'a1', tag_ids: [] }] }, async () => {
    const d = mkDlg(); (await import('../dialogs/subscription-charges.js')).open({ merchantId: 'SHOP X', currency: 'EGP', amount: 50, shared: false, name: 'Shop' });
    await new Promise(r => setTimeout(r, 50));
    assert.ok(d.textContent.includes('Charges of Shop') && d.textContent.includes('1 charge') && d.textContent.includes('Declined attempts are not counted'), d.textContent.slice(0, 400));
  });
});

test('ask-one: domain control saves a cleaned value, rejects https://, disables Save while saving, keeps dialog open on failure', async () => {
  const { open } = await import('../dialogs/ask-one.js');
  const d = mkDlg(); let saved = [], release, mode = 'ok';
  open({ question: 'Website?', control: 'domain', value: '', label: 'Website',
    onSave: v => { saved.push(v); return new Promise(res => { release = () => res(mode === 'fail' ? { error: true } : {}); }); } });
  const input = d.querySelector('input'), form = d.querySelector('form'), save = buttons(d).find(b => b.attrs.type === 'submit');
  assert.ok(input && form && save);
  const type = v => { input.attrs.value = v; input.value = v; press(input, 'input'); };
  type('https://x.com'); press(form, 'submit'); await new Promise(r => setTimeout(r, 5));
  assert.equal(saved.length, 0); assert.ok(d.textContent.includes('Type only the website name'));
  type('  Pixelio.COM '); press(form, 'submit'); await new Promise(r => setTimeout(r, 5));
  assert.deepEqual(saved, ['pixelio.com']); assert.equal(save.disabled, true, 'Save disabled while saving');
  mode = 'fail'; release(); await new Promise(r => setTimeout(r, 5));
  assert.equal(save.disabled, false); assert.equal(d.open, true, 'failed save keeps dialog open'); assert.ok(d.textContent.includes('Could not save'));
  press(form, 'submit'); await new Promise(r => setTimeout(r, 5)); mode = 'ok'; release(); await new Promise(r => setTimeout(r, 5));
  assert.equal(d.open, false, 'success closes (no next)');
});

test('ask-one: empty domain is left to validate; suggest button fills the value', async () => {
  const { open } = await import('../dialogs/ask-one.js');
  const d = mkDlg(); const saved = [];
  open({ question: 'Category?', control: 'category', value: '', label: 'Category', options: [{ value: 'food', label: 'Food' }, { value: 'fuel', label: 'Fuel' }],
    suggest: { line: 'Looks like Food', use: 'Use Food', value: 'food' }, validate: v => (v ? '' : 'Pick one'), onSave: v => { saved.push(v); } });
  const form = d.querySelector('form');
  press(form, 'submit'); await new Promise(r => setTimeout(r, 5));
  assert.equal(saved.length, 0); assert.ok(d.textContent.includes('Pick one'));
  press(buttons(d).find(b => b.textContent === 'Use Food')); press(form, 'submit'); await new Promise(r => setTimeout(r, 5));
  assert.deepEqual(saved, ['food']);
});

test('subscriptions: orphan link row has no charges button; a normal row has one', async () => {
  await withRows({ merchants: [{ id: 'LIVEC', display_name: 'Livec' }], subscriptions: [sb('LIVEC', { status: 'Active', last_charge: '2026-11-01' })],
    subscription_links: [{ id: 9, name: 'Orphanly', merchant_id: null, amount: 30, currency: 'EGP', cycle: 'Monthly', app_domain: null }] }, async () => {
    const queried = [];
    const orig = db.from;
    db.from = table => { queried.push(table); return orig.call(db, table); };
    const { box } = await mount('../screens/subscriptions.js');
    queried.length = 0; // the screen's own load queries are not the point: only calls after render count
    const wraps = box.querySelectorAll('div').filter(e => e.classList.contains('sub2'));
    const has = w => w.querySelectorAll('button').some(b => b.classList.contains('sub2-chg'));
    const orphan = wraps.find(w => w.textContent.includes('Orphanly')), normal = wraps.find(w => w.textContent.includes('Livec'));
    assert.ok(orphan && normal, wraps.map(w => w.textContent).join(' | '));
    try {
      assert.equal(has(orphan), false); assert.equal(has(normal), true);
      // no button means no click path: clicking the orphan row opens no charges query
      for (const w of wraps) if (w === orphan) for (const e of w.walk()) if (e.tagName === 'BUTTON' && e.classList.contains('sub2-chg')) press(e);
      await new Promise(r => setTimeout(r, 30));
      assert.equal(queried.includes('v_transactions'), false, queried.join(','));
    } finally { db.from = orig; }
  });
});

test('review: after the walk closes, focus goes to the re-rendered "Ask one by one" button of that case', async () => {
  await withRows({ v_review: [], subscription_links: [{ id: 1, name: 'Tunely Music', merchant_id: null, amount: 60, currency: 'EGP', cycle: 'Monthly', app_domain: null }] }, async () => {
    const { box } = await mount('../screens/review.js');
    const d = new El('dialog'); d.id = 'dlg'; d.showModal = () => {}; d.close = () => {}; body.append(d);
    const old = [...box.walk()].find(e => e.attrs['data-case'] === 'B'); assert.ok(old);
    press(old);
    old.remove(); // the screen re-rendered after a save
    const fresh = new El('button'); fresh.attrs['data-case'] = 'B'; let focused = false; fresh.focus = () => { focused = true; }; box.append(fresh);
    press(d, 'close'); await new Promise(r => setTimeout(r, 250));
    assert.ok(focused);
  });
});

// ---- 244: "Show charges" on Review ----
const chgBtns = el => [...el.walk()].filter(e => e.tagName === 'BUTTON' && e.classList.contains('sub2-chg'));
test('review 244: case A rows each have a charges button, labelled with the merchant, outside the Assign button', async () => {
  const { box } = await mount('../screens/review.js');
  const b = chgBtns(box);
  assert.equal(b.length, 2, 'one per v_review row');
  assert.ok(b.every(x => /^Show charges of /.test(x.attrs['aria-label']) && x.attrs.title === x.attrs['aria-label']));
  assert.ok(b.every(x => !x.parentNode.classList.contains('btn')));
});
test('review 244: D gets a charges button beside the ask row, not inside it; B (no merchant) gets none', async () => {
  await withRows({ v_review: [], merchants: [{ id: 'LIVEC', display_name: 'Livec' }], subscriptions: [sb('LIVEC', { status: 'Active', last_charge: '2026-11-01' })],
    subscription_links: [{ id: 9, name: 'Orphanly', merchant_id: null, amount: 30, currency: 'EGP', cycle: 'Monthly', app_domain: null }] }, async () => {
    const { box } = await mount('../screens/review.js');
    const t = box.textContent;
    assert.ok(t.includes('Not linked to an app') && t.includes('Needs a website'), t.slice(0, 300));
    const b = chgBtns(box);
    assert.equal(b.length, 1, 'only the D row with a merchant; B link has none');
    assert.equal(b[0].attrs['aria-label'], 'Show charges of Livec');
    const wrap = b[0].parentNode;
    assert.ok(wrap.classList.contains('sub2'));
    const ask = wrap.childNodes.find(c => c !== b[0]);
    assert.ok(ask && !ask.contains(b[0]), 'button is a sibling of the ask row');
  });
});

test('charges dialog 244: currency filter only when a currency is given', async () => {
  const { open } = await import('../dialogs/subscription-charges.js');
  const orig = db.from;
  const run = async args => {
    const calls = [];
    db.from = () => { const q = new Proxy({}, { get: (_, k) => k === 'then' ? ok => Promise.resolve({ data: [], error: null, count: 0 }).then(ok) : (...a) => (calls.push([k, ...a]), q) }); return q; };
    mkDlg(); open({ merchantId: 'M1', name: 'Shop', ...args });
    await new Promise(r => setTimeout(r, 30));
    return calls.filter(c => c[0] === 'eq');
  };
  try {
    const none = await run({});
    assert.deepEqual(none, [['eq', 'merchant_id', 'M1']]);
    const some = await run({ currency: 'USD' });
    assert.deepEqual(some, [['eq', 'merchant_id', 'M1'], ['eq', 'currency', 'USD']]);
    const shared = await run({ currency: 'EGP', shared: true, amount: 7 });
    assert.ok(shared.some(c => c[1] === 'amount' && c[2] === 7) && shared.some(c => c[1] === 'currency'));
  } finally { db.from = orig; }
});

// ---- 252: Merchants screen category revert, merge dialog, Transactions merchant filter (made-up merchants) ----
const MM = [
  { id: 'ALPHA SHOP', display_name: 'Alpha Shop', category_id: 'food', logo_data: null, tx_count: 3, spent_egp: 250, last_seen: '2026-11-03' },
  { id: 'BETA CAFE', display_name: 'Beta Cafe', category_id: 'food', logo_data: null, tx_count: 2, spent_egp: 90, last_seen: '2026-11-02' },
  { id: 'GAMMA MART', display_name: null, category_id: 'uncategorised', logo_data: null, tx_count: 1, spent_egp: 10, last_seen: '2026-10-02' },
];
const tick = (ms = 20) => new Promise(r => setTimeout(r, ms));
const chain = res => { const q = new Proxy({}, { get: (_, k) => (k === 'then' ? (ok, bad) => Promise.resolve(res).then(ok, bad) : () => q) }); return q; };
// Run fn with db.from/db.rpc stubbed; script(table) may return a result to override, or undefined for the default rows.
async function stubbed(script, fn) {
  const from = db.from, rpc = db.rpc, calls = [], rpcs = [];
  db.from = t => script?.(t, calls) ?? from(t);
  db.rpc = (name, args) => { rpcs.push([name, args]); return Promise.resolve(script?.rpc?.(name, args) ?? { data: { moved_tx: 3 }, error: null }); };
  try { return await fn({ calls, rpcs }); } finally { db.from = from; db.rpc = rpc; }
}
const realFrom = db.from; // merchants reads keep the default rows; only update() is replaced
const withUpdate = update => new Proxy(realFrom('merchants'), { get: (q, k) => (k === 'update' ? update : q[k]) });
async function mountMerchants() {
  const d = mkDlg(), box = new El('main'), toastEl = new El('div'); toastEl.id = 'toast'; body.append(toastEl);
  const { render } = await import('../screens/merchants.js');
  await render(box, {}); await tick();
  return { d, box, toastEl };
}
const byText = (root, text, tag = 'BUTTON') => [...root.walk()].find(e => e.tagName === tag && e.textContent.startsWith(text));
const pickOption = async (cb, text) => { press(cb.querySelector('.cb-trigger')); const o = [...cb.walk()].find(e => e.classList.contains('cb-opt') && e.textContent.startsWith(text)); assert.ok(o, `option ${text}`); press(o); await tick(); };
const cbOf = box => [...box.walk()].find(e => e.classList.contains('cb') && e.querySelector('.cb-label')?.textContent === 'Category of Alpha Shop');

test('merchants: failed category save reverts the picker and toasts, nothing else changes', async () => {
  await withRows({ v_merchants: MM }, async () => {
    const wrote = [];
    await stubbed(t => t === 'merchants' ? withUpdate(v => (wrote.push(v), chain({ data: null, error: { message: 'denied' } }))) : undefined, async () => {
      const { box, toastEl } = await mountMerchants();
      const cb = cbOf(box);
      assert.ok(cb, 'category combobox of the first row');
      assert.equal(cb.querySelector('.cb-val').textContent, 'Food');
      await pickOption(cb, 'No category');
      assert.deepEqual(wrote, [{ category_id: 'uncategorised' }]);
      assert.equal(cb.value, 'food', 'value reverted');
      assert.equal(cb.querySelector('.cb-val').textContent, 'Food', 'trigger shows the old category again');
      assert.ok(toastEl.textContent.includes('Couldn’t save'), toastEl.textContent);
    });
  });
});

test('merchants: successful category save keeps the new value and toasts the name', async () => {
  await withRows({ v_merchants: MM }, async () => {
    await stubbed(t => t === 'merchants' ? withUpdate(() => chain({ data: null, error: null })) : undefined, async () => {
      const { box, toastEl } = await mountMerchants();
      const cb = cbOf(box);
      await pickOption(cb, 'No category');
      assert.equal(cb.value, 'uncategorised'); assert.ok(toastEl.textContent.includes('Alpha Shop'), toastEl.textContent);
    });
  });
});

// Opens the merge dialog from the Merchants screen with the Alpha row as the start merchant.
async function openMerge() {
  const m = await mountMerchants();
  press([...m.box.walk()].find(e => e.attrs['aria-label'] === 'Merge Alpha Shop with other merchants'));
  return m;
}
const addMerchant = async (d, name) => pickOption(d.querySelectorAll('.cb')[0], name);
const SUBS_OK = t => (t === 'subscription_links' ? chain({ data: [], error: null }) : undefined);

test('merge dialog: one merchant blocks Review, shows the hint, never reads links', async () => {
  await withRows({ v_merchants: MM }, async () => {
    let linkReads = 0;
    await stubbed(t => { if (t === 'subscription_links') linkReads++; return SUBS_OK(t); }, async ({ rpcs }) => {
      const { d } = await openMerge();
      assert.equal(d.open, true);
      const next = byText(d, 'Review merge');
      assert.equal(next.getAttribute('aria-disabled'), 'true');
      assert.ok(d.textContent.includes('Choose at least 2 merchants to merge.'));
      press(next); await tick();
      assert.equal(linkReads, 0); assert.equal(rpcs.length, 0); assert.ok(d.textContent.includes('Merge merchants'), 'still on the choose step');
      await addMerchant(d, 'Beta Cafe');
      assert.equal(byText(d, 'Review merge').getAttribute('aria-disabled'), 'false');
      assert.ok(!d.textContent.includes('Choose at least 2'));
    });
  });
});

test('merge dialog: confirm step warns, no comes-back limit (031), double click makes one rpc with {keep, merge}', async () => {
  await withRows({ v_merchants: MM }, async () => {
    await stubbed(SUBS_OK, async ({ rpcs }) => {
      const { d, toastEl } = await openMerge();
      await addMerchant(d, 'Beta Cafe');
      press(byText(d, 'Review merge')); await tick();
      assert.ok(d.textContent.includes('This cannot be undone.'), d.textContent);
      assert.ok(!d.textContent.includes('that merchant comes back'), 'no limit text after 031');
      assert.ok(d.textContent.replace(/[\u2068\u2069]/g, '').includes('into Alpha Shop?'), d.textContent.slice(0, 200));
      const go = byText(d, 'Merge and delete'); assert.ok(go);
      press(go); press(go); await tick();
      assert.equal(rpcs.length, 1, 'exactly one rpc');
      assert.deepEqual(rpcs[0], ['merge_merchants', { keep: 'ALPHA SHOP', merge: ['BETA CAFE'] }]);
      assert.equal(d.open, false, 'success closes the dialog');
      assert.ok(toastEl.textContent.includes('Merged'), toastEl.textContent);
    });
  });
});

test('merge dialog: rpc error keeps the dialog open with the banner and re-enables the button', async () => {
  await withRows({ v_merchants: MM }, async () => {
    const script = SUBS_OK; script.rpc = () => ({ data: null, error: { message: 'boom' } });
    await stubbed(script, async ({ rpcs }) => {
      const { d } = await openMerge();
      await addMerchant(d, 'Beta Cafe'); press(byText(d, 'Review merge')); await tick();
      const go = byText(d, 'Merge and delete'), back = byText(d, 'Back');
      press(go); assert.equal(go.disabled, true, 'disabled while merging'); await tick();
      assert.equal(d.open, true);
      assert.ok(d.textContent.includes('Couldn’t merge. Nothing was changed. Try again.'), d.textContent);
      assert.equal(go.disabled, false); assert.equal(back.disabled, false);
      assert.equal(go.getAttribute('aria-busy'), null); assert.equal(go.getAttribute('aria-disabled'), null);
      script.rpc = undefined; press(go); await tick();
      assert.equal(rpcs.length, 2, 'retry allowed after an error'); assert.equal(d.open, false);
    });
  });
});

test('merge dialog: a thrown rpc is treated as an error too', async () => {
  await withRows({ v_merchants: MM }, async () => {
    await stubbed(SUBS_OK, async () => {
      const { d } = await openMerge(); await addMerchant(d, 'Beta Cafe'); press(byText(d, 'Review merge')); await tick();
      db.rpc = () => Promise.reject(new Error('network'));
      press(byText(d, 'Merge and delete')); await tick();
      assert.equal(d.open, true); assert.ok(d.textContent.includes('Couldn’t merge'));
    });
  });
});

test('merge dialog: a failed links read stays on the choose step with an error and a usable button', async () => {
  await withRows({ v_merchants: MM }, async () => {
    await stubbed(t => (t === 'subscription_links' ? chain({ data: null, error: { message: 'nope' } }) : undefined), async ({ rpcs }) => {
      const { d } = await openMerge(); await addMerchant(d, 'Beta Cafe');
      const next = byText(d, 'Review merge'); press(next); await tick();
      assert.ok(d.textContent.includes('Couldn’t check subscription links. Nothing was changed. Try again.'), d.textContent);
      assert.ok(d.textContent.includes('Merge merchants') && !d.textContent.includes('This cannot be undone.'), 'still on the choose step');
      assert.equal(next.getAttribute('aria-disabled'), 'false'); assert.equal(rpcs.length, 0);
    });
  });
});

test('merge dialog: Back from confirm returns to the choose step', async () => {
  await withRows({ v_merchants: MM }, async () => {
    await stubbed(SUBS_OK, async () => {
      const { d } = await openMerge(); await addMerchant(d, 'Beta Cafe'); press(byText(d, 'Review merge')); await tick();
      press(byText(d, 'Back')); await tick();
      assert.ok(d.textContent.includes('Merge merchants') && byText(d, 'Review merge'));
    });
  });
});

// Transactions merchant filter. The module keeps filter state between renders, so each case uses different params.
async function txCalls(params, run) {
  const from = db.from, calls = [];
  db.from = t => { if (t !== 'v_transactions') return from(t); const q = new Proxy({}, { get: (_, k) => (k === 'then' ? (ok, bad) => Promise.resolve({ data: [], error: null, count: 0 }).then(ok, bad) : (...a) => { calls.push([k, ...a]); return q; }) }); return q; };
  try {
    const box = new El('main'); body.replaceChildren(box);
    await (await import('../screens/transactions.js')).render(box, params); await tick();
    return run(box, calls);
  } finally { db.from = from; }
}
test('transactions: merchant param filters by merchant_id across months, shows chip and Back, hides month picker', async () => {
  await txCalls({ merchant: 'SHOP X' }, (box, calls) => {
    assert.ok(calls.some(c => c[0] === 'eq' && c[1] === 'merchant_id' && c[2] === 'SHOP X'));
    assert.ok(!calls.some(c => c[0] === 'eq' && c[1] === 'month'), 'no month filter');
    const chip = [...box.querySelectorAll('.chip')].find(c => c.textContent.includes('Shop'));
    assert.ok(chip, 'merchant chip'); assert.ok(chip.querySelector('.chip-x'), 'chip is removable');
    assert.equal(chip.querySelector('.chip-x').getAttribute('aria-label'), 'Remove filter: Shop');
    const back = box.querySelectorAll('a').find(a => a.getAttribute('href') === '#merchants');
    assert.ok(back && back.textContent.includes('Back to Merchants') && !back.hidden);
    assert.equal(box.querySelector('.month').hidden, true, 'month picker hidden');
    assert.ok(box.textContent.includes('All months'), 'note replaces the picker');
  });
});
test('transactions: the Expenses filter asks v_transactions for is_spend=true, not a kind list', async () => {
  await txCalls({ show: 'exp' }, (box, calls) => {
    assert.ok(calls.some(c => c[0] === 'eq' && c[1] === 'is_spend' && c[2] === true), JSON.stringify(calls));
    assert.ok(!calls.some(c => c[0] === 'in' && c[1] === 'kind'), 'no kind list');
  });
});
test('transactions: without a merchant param the month filter applies, no chip, Back and note hidden', async () => {
  await txCalls({ q: 'zzz' }, (box, calls) => {
    assert.ok(calls.some(c => c[0] === 'eq' && c[1] === 'month'));
    assert.ok(!calls.some(c => c[1] === 'merchant_id' && c[0] === 'eq'));
    assert.equal(box.querySelector('.month').hidden, false);
    const back = box.querySelectorAll('a').find(a => a.getAttribute('href') === '#merchants');
    assert.ok(back.hidden);
  });
});

test('transactions: account param filters by account_id across months, card chip, Back to Accounts', async () => {
  await txCalls({ account: 'a1' }, (box, calls) => {
    assert.ok(calls.some(c => c[0] === 'eq' && c[1] === 'account_id' && c[2] === 'a1'));
    assert.ok(!calls.some(c => c[0] === 'eq' && c[1] === 'month'), 'no month filter');
    const chip = [...box.querySelectorAll('.chip')].find(c => c.textContent.includes('Card'));
    assert.ok(chip && chip.querySelector('.chip-x').getAttribute('aria-label') === 'Remove filter: Card');
    const back = box.querySelectorAll('a').find(a => a.getAttribute('href') === '#accounts');
    assert.ok(back && back.textContent.includes('Back to Accounts') && !back.hidden);
    assert.equal(box.querySelector('.month').hidden, true);
  });
});

// ---- 252 follow-up: Merchants screen states, Arabic, row tap, dimmed empty row; unknown merchant; merge success event ----
const rowOf = (box, label) => [...box.walk()].find(e => e.tagName === 'BUTTON' && (e.attrs['aria-label'] || '').startsWith(label));
test('merchants: rows show name, count and amount; tap goes to the encoded merchant filter; 0-transaction row is dimmed and last', async () => {
  await withRows({ v_merchants: [MM[2], { ...MM[0], id: 'ALPHA & SHOP' }, { id: 'EMPTY ONE', display_name: 'Empty One', category_id: 'food', logo_data: null, tx_count: 0, spent_egp: 0, last_seen: null }] }, async () => {
    const { box } = await mountMerchants();
    const rows = box.querySelectorAll('.mrow');
    assert.equal(rows.length, 3);
    assert.ok(rows[0].textContent.includes('Alpha Shop') && rows[0].textContent.includes('3 transactions') && /250/.test(rows[0].textContent), rows[0].textContent);
    assert.ok(rows[2].classList.contains('dim') && rows[2].textContent.includes('Empty One') && rows[2].textContent.includes('No transactions yet'));
    assert.ok(!rows[0].classList.contains('dim'));
    press(rowOf(box, 'Show transactions of Alpha Shop'));
    assert.equal(location.hash, '#transactions?merchant=ALPHA%20%26%20SHOP');
    location.hash = '#overview';
  });
});
test('merchants: empty state', async () => {
  await withRows({ v_merchants: [] }, async () => {
    const { box } = await mountMerchants();
    assert.ok(box.textContent.includes('No merchants yet') && box.querySelectorAll('.mrow').length === 0, box.textContent);
  });
});
test('merchants: error state, Try again reloads the list', async () => {
  await withRows({ v_merchants: MM }, async () => {
    let fail = true;
    await stubbed(t => (t === 'v_merchants' && fail ? chain({ data: null, error: { message: 'down' } }) : undefined), async () => {
      const { box } = await mountMerchants();
      assert.ok(box.textContent.includes('Couldn’t load merchants'), box.textContent);
      fail = false; press(byText(box, 'Try again')); await tick();
      assert.equal(box.querySelectorAll('.mrow').length, 3); assert.ok(!box.textContent.includes('Couldn’t load'));
    });
  });
});
test('merchants: Arabic title, count and empty state', async () => {
  const { setLang } = await import('../i18n.js');
  setLang('ar');
  try {
    await withRows({ v_merchants: MM }, async () => {
      const { box } = await mountMerchants();
      assert.ok(box.textContent.includes('التجار') && box.textContent.includes('3 معاملات'), box.textContent.slice(0, 200));
    });
    await withRows({ v_merchants: [] }, async () => { const { box } = await mountMerchants(); assert.ok(box.textContent.includes('لا يوجد تجار بعد'), box.textContent); });
  } finally { setLang('en'); }
});
test('transactions: an unknown merchant id shows the no-match state', async () => {
  await txCalls({ merchant: 'NOPE UNKNOWN' }, box => { assert.ok(box.textContent.includes('No matching transactions'), box.textContent.slice(0, 300)); });
});
test('merge dialog: success dispatches floosy:data-changed once', async () => {
  await withRows({ v_merchants: MM }, async () => {
    await stubbed(SUBS_OK, async () => {
      const { d } = await openMerge(); await addMerchant(d, 'Beta Cafe'); press(byText(d, 'Review merge')); await tick();
      const ev = [], orig = globalThis.dispatchEvent; globalThis.dispatchEvent = e => { ev.push(e.type); };
      try { press(byText(d, 'Merge and delete')); await tick(); } finally { globalThis.dispatchEvent = orig; }
      assert.deepEqual(ev.filter(t => t === 'floosy:data-changed'), ['floosy:data-changed']);
    });
  });
});

test('manual dialog 263: Cash is offered once (the real account) and a cash expense saves account_id "cash"', async () => {
  const inserts = [];
  const orig = db.from;
  db.from = table => { const ins = []; const q = new Proxy({}, { get: (_, k) => k === 'then' ? (ok, bad) => Promise.resolve({ data: ins.length ? [{ id: 9 }] : ROWS[table] ?? [], error: null }).then(ok, bad)
    : (...a) => { if (k === 'insert') { inserts.push(a[0]); ins.push(1); } return q; } }); return q; };
  El.prototype.showPopover ??= () => {}; El.prototype.hidePopover ??= () => {}; El.prototype.getBoundingClientRect ??= () => ({ left: 0, right: 0, top: 0, bottom: 0 });
  try {
    invalidate();
    const d = mkDlg(); const tst = new El('div'); tst.id = 'toast'; body.append(tst); (await import('../dialogs/manual-transaction.js')).open({});
    await new Promise(r => setTimeout(r, 50));
    const acct = d.querySelector('[id="c-acct"]');
    press(acct);
    const names = [...d.walk()].filter(e => e.classList.contains('cb-opt') && e.textContent.trim().startsWith('Cash')).map(e => e.textContent.trim());
    assert.equal(names.filter(n => n === 'Cash').length, 1, names.join());
    const set = (el, v) => { el.value = v; };
    const inputs = [...d.walk()].filter(e => e.tagName === 'INPUT');
    set(inputs.find(i => i.id === 'c-amt') ?? inputs[0], '10'); set(d.querySelector('[id="c-what"]') ?? inputs[1], 'coffee'); set(d.querySelector('[id="c-date"]'), cairoToday()); set(d.querySelector('[id="c-note"]'), ''); set(d.querySelector('[id="c-rate"]'), '');
    press(d.querySelector('[id="c-cat"]')); press([...d.walk()].find(e => e.classList.contains('cb-opt') && e.textContent.includes('Food')));
    press(d.querySelector('form'), 'submit');
    await new Promise(r => setTimeout(r, 50));
    assert.equal(inserts.length, 1, 'insert called');
    assert.equal(inserts[0].account_id, 'cash');
  } finally { db.from = orig; invalidate(); }
});

test('accounts: rows sorted, cash last with no transactions, tap goes to the encoded account filter', async () => {
  const box = new El('main');
  const { render } = await import('../screens/accounts.js');
  await render(box, {}); await tick();
  const rows = box.querySelectorAll('.mrow');
  assert.equal(rows.length, 2);
  assert.ok(rows[0].textContent.includes('Salary') && rows[0].textContent.includes('•••• 4017') && rows[0].textContent.includes('2 transactions'), rows[0].textContent);
  assert.ok(rows[1].classList.contains('dim') && rows[1].textContent.includes('Cash') && rows[1].textContent.includes('No transactions yet'));
  press(rowOf(box, 'Show transactions of Salary'));
  assert.equal(location.hash, '#transactions?account=CIB%3A4017');
  location.hash = '#overview';
});

// ---- 268: accounts tab, account edit dialog, account filter, tag wording ----
const AT = [{ id: 't1', name: 'Work', name_ar: 'عمل', color: 1, disabled: false }, { id: 't2', name: 'Trip', name_ar: 'رحلة', color: 2, disabled: false }];
const ACC = [{ id: 'CIB:4017', bank: 'CIB', type: 'card', label: 'Salary', tag_ids: ['t1'], tx_count: 2, spent_egp: 120, last_seen: '2026-11-03' },
  { id: 'HSBC:main', bank: 'HSBC', type: 'account', label: null, tag_ids: [], tx_count: 1, spent_egp: 500, last_seen: '2026-11-04' },
  { id: 'cash', bank: 'cash', type: 'cash', label: null, tag_ids: [], tx_count: 0, spent_egp: 0, last_seen: null }];
const mountAccounts = async () => { const box = new El('main'); await (await import('../screens/accounts.js')).render(box, {}); await tick(); return box; };

test('accountName: label, cash default EN and AR, unknown id, blank label', async () => {
  const { accountName } = await import('../data.js'), { setLang } = await import('../i18n.js');
  assert.equal(accountName({ id: 'CIB:1111', label: ' Main ' }), 'Main');
  assert.equal(accountName({ id: 'cash', label: null }), 'Cash');
  assert.equal(accountName({ id: 'x:2222', label: '  ' }), 'x:2222');
  assert.equal(accountName('nope:0000'), 'nope:0000', 'unknown id falls back to the id');
  assert.equal(accountName(null), '');
  setLang('ar');
  try { assert.equal(accountName({ id: 'cash', label: null }), 'نقدي'); assert.equal(accountName({ id: 'cash', label: 'Wallet' }), 'Wallet'); } finally { setLang('en'); }
});

test('accounts: sort by spend, mask shown only for BANK:1234, tag chip, Cash has no mask', async () => {
  await withRows({ v_accounts: ACC, tags: AT }, async () => {
    const rows = (await mountAccounts()).querySelectorAll('.mrow');
    assert.equal(rows.length, 3);
    assert.ok(rows[0].textContent.includes('HSBC:main') && !rows[0].textContent.includes('••••'), rows[0].textContent);
    assert.ok(rows[1].textContent.includes('Salary') && rows[1].textContent.includes('•••• 4017') && rows[1].textContent.includes('Work'), rows[1].textContent);
    assert.ok(rows[2].classList.contains('dim') && rows[2].textContent.includes('Cash') && !rows[2].textContent.includes('••••'));
  });
});
test('accounts: pencil opens the edit dialog, not the transactions filter', async () => {
  await withRows({ v_accounts: ACC, tags: AT }, async () => {
    const d = mkDlg(); location.hash = '#accounts';
    const box = await mountAccounts();
    press(rowOf(box, 'Edit Salary'));
    assert.equal(location.hash, '#accounts'); assert.equal(d.open, true);
    assert.ok(d.textContent.includes('Edit account'), d.textContent.slice(0, 120));
  });
});
test('accounts: only Cash shows the bank-messages hint; empty list renders no rows', async () => {
  await withRows({ v_accounts: [ACC[2]] }, async () => {
    const box = await mountAccounts();
    assert.equal(box.querySelectorAll('.mrow').length, 1); assert.ok(box.textContent.includes('Bank accounts appear after'), box.textContent);
  });
  await withRows({ v_accounts: [] }, async () => { assert.equal((await mountAccounts()).querySelectorAll('.mrow').length, 0); });
});
test('accounts: error state, Try again reloads', async () => {
  let fail = true;
  await withRows({ v_accounts: ACC, tags: AT }, async () => {
    await stubbed(t => (t === 'v_accounts' && fail ? chain({ data: null, error: { message: 'down' } }) : undefined), async () => {
      const box = await mountAccounts();
      assert.ok(box.textContent.includes('Couldn’t load accounts'), box.textContent);
      fail = false; press(byText(box, 'Try again')); await tick();
      assert.equal(box.querySelectorAll('.mrow').length, 3); assert.ok(!box.textContent.includes('Couldn’t load'));
    });
  });
});
test('accounts: Arabic title and count', async () => {
  const { setLang } = await import('../i18n.js'); setLang('ar');
  try { await withRows({ v_accounts: ACC, tags: AT }, async () => { const box = await mountAccounts(); assert.ok(box.textContent.includes('الحسابات') && box.textContent.includes('3 حسابات') && box.textContent.includes('نقدي'), box.textContent.slice(0, 200)); }); } finally { setLang('en'); }
});

// account-edit dialog: writes recorded per table/verb
async function openEdit(acc, opts, { fail } = {}) {
  const d = mkDlg(), toastEl = new El('div'); toastEl.id = 'toast'; body.append(toastEl);
  const log = [], done = []; let dc = 0; const orig = globalThis.dispatchEvent; globalThis.dispatchEvent = e => { if (e.type === 'floosy:data-changed') dc++; };
  const from = db.from;
  db.from = table => { const call = { table }; const q = new Proxy({}, { get: (_, k) => k === 'then' ? (ok, bad) => { log.push(call); return Promise.resolve({ data: null, error: (typeof fail === 'function' ? fail(call) : fail) ? { message: 'x' } : null }).then(ok, bad); }
    : (...a) => { (call.ops ??= []).push([k, ...a]); return q; } }); return q; };
  (await import('../dialogs/account-edit.js')).open(acc, { tags: AT, onDone: () => done.push(1), ...opts });
  const fin = () => { db.from = from; globalThis.dispatchEvent = orig; invalidate(); };
  const input = d.querySelector('input'); input.value = acc.label ?? ''; // the DOM stub does not mirror the value attribute
  return { d, log, done, dc: () => dc, toastEl, fin, input, form: d.querySelector('form') };
}
const submit = async f => { press(f.form, 'submit'); await tick(); };
const tog = (d, id) => press(d.querySelector(`[data-t="${id}"]`));

test('account edit: rename sends update({label}), closes, calls onDone once', async () => {
  const f = await openEdit(ACC[0], { tagIds: ['t1'], count: 2 });
  try {
    assert.ok(f.d.textContent.includes('2 transactions') && f.d.textContent.includes('•••• 4017'));
    f.input.value = '  Pay card '; await submit(f);
    assert.equal(f.log.length, 1); assert.equal(f.log[0].table, 'accounts');
    assert.deepEqual(f.log[0].ops.find(o => o[0] === 'update')[1], { label: 'Pay card' });
    assert.deepEqual(f.log[0].ops.find(o => o[0] === 'eq').slice(1), ['id', 'CIB:4017']);
    assert.equal(f.d.open, false); assert.deepEqual(f.done, [1]); assert.equal(f.dc(), 1);
  } finally { f.fin(); }
});
test('account edit: empty name and the default name both send label null', async () => {
  for (const v of ['', 'Cash']) {
    const f = await openEdit({ id: 'cash', bank: 'cash', type: 'cash', label: 'Wallet' }, {});
    try {
      f.input.value = v; await submit(f);
      assert.equal(f.log.length, 1, `value "${v}"`); assert.deepEqual(f.log[0].ops.find(o => o[0] === 'update')[1], { label: null });
    } finally { f.fin(); }
  }
});
test('account edit: unchanged name and tags writes nothing', async () => {
  const f = await openEdit(ACC[0], { tagIds: ['t1'] });
  try { await submit(f); assert.equal(f.log.length, 0); assert.deepEqual(f.done, [1]); } finally { f.fin(); }
});
test('account edit: tag on sends one insert, tag off one delete, with the right ids', async () => {
  let f = await openEdit(ACC[0], { tagIds: ['t1'] });
  try {
    tog(f.d, 't2'); await submit(f);
    assert.equal(f.log.length, 1); assert.equal(f.log[0].table, 'account_tags');
    assert.deepEqual(f.log[0].ops.find(o => o[0] === 'insert')[1], [{ account_id: 'CIB:4017', tag_id: 't2' }]);
  } finally { f.fin(); }
  f = await openEdit(ACC[0], { tagIds: ['t1'] });
  try {
    tog(f.d, 't1'); await submit(f);
    assert.equal(f.log.length, 1); assert.ok(f.log[0].ops.some(o => o[0] === 'delete'));
    const eqs = f.log[0].ops.filter(o => o[0] === 'eq').map(o => o.slice(1).join('='));
    assert.deepEqual(eqs, ['account_id=CIB:4017', 'tag_id=t1']);
  } finally { f.fin(); }
});
test('account edit: failed save keeps the dialog open with a banner, no onDone or data-changed', async () => {
  const f = await openEdit(ACC[0], { tagIds: [] }, { fail: true });
  try {
    f.input.value = 'New'; await submit(f);
    assert.equal(f.d.open, true); assert.ok(f.d.textContent.includes('Couldn’t save'), f.d.textContent);
    assert.deepEqual(f.done, []); assert.equal(f.dc(), 0);
  } finally { f.fin(); }
});
test('account edit: retry after a partial failure sends only what is still different', async () => {
  let failDelete = true;
  const f = await openEdit(ACC[0], { tagIds: ['t1'] }, { fail: c => failDelete && c.ops.some(o => o[0] === 'delete') });
  try {
    f.input.value = 'New'; tog(f.d, 't2'); tog(f.d, 't1'); await submit(f);
    assert.deepEqual(f.log.map(c => c.table + ':' + c.ops[0][0]), ['accounts:update', 'account_tags:insert', 'account_tags:delete']);
    assert.equal(f.d.open, true); assert.deepEqual(f.done, []); assert.equal(f.dc(), 1);
    failDelete = false; f.log.length = 0; await submit(f);
    assert.deepEqual(f.log.map(c => c.table + ':' + c.ops[0][0]), ['account_tags:delete']);
    assert.deepEqual(f.done, [1]); assert.equal(f.dc(), 2);
  } finally { f.fin(); }
});
test('account edit: name over 60 characters is rejected before any write', async () => {
  const f = await openEdit(ACC[0], {});
  try { f.input.value = 'x'.repeat(61); await submit(f); assert.equal(f.log.length, 0); assert.ok(f.d.textContent.includes('up to 60 characters')); assert.equal(f.d.open, true); } finally { f.fin(); }
});

test('transactions: unknown account id shows the empty state and the id as chip', async () => {
  await txCalls({ account: 'ZZ:0000' }, box => { assert.ok(box.textContent.includes('No matching transactions'), box.textContent.slice(0, 300)); assert.ok(box.textContent.includes('ZZ:0000')); });
});
test('transactions: account chip shows the cash default name', async () => {
  await txCalls({ account: 'cash' }, (box, calls) => {
    assert.ok(calls.some(c => c[0] === 'eq' && c[1] === 'account_id' && c[2] === 'cash'));
    assert.ok([...box.querySelectorAll('.chip')].some(c => c.textContent.includes('Cash')));
  });
});

test('manual dialog 263: bank (SMS) row does not offer Cash', async () => {
  await withRows({ v_transactions: [], transactions: [] }, async () => {
    const row = { id: 's1', source: 'sms', occurred_at: '2026-11-03T10:00:00Z', amount: 10, description: 'x', category_override: null, note: null, kind: 'charge', currency: 'EGP', account_id: 'a1', merchant_id: null, fx_rate: null, fx_source: null, bank_values: {}, hidden: false };
    await stubbed(t => (t === 'transactions' ? chain({ data: row, error: null, count: 0 }) : undefined), async () => {
      El.prototype.showPopover ??= () => {};
      const d = mkDlg(); const tst = new El('div'); tst.id = 'toast'; body.append(tst);
      (await import('../dialogs/manual-transaction.js')).open({ id: 's1' }); await tick(50);
      press(d.querySelector('[id="c-acct"]'));
      const opts = [...d.walk()].filter(e => e.classList.contains('cb-opt')).map(e => e.textContent.trim());
      assert.ok(opts.includes('Card'), opts.join()); assert.ok(!opts.includes('Cash'), opts.join());
    });
  });
});

test('tagChip fromAccount: category, account and both wordings (EN and AR)', async () => {
  const { tagChip, tagFromText } = await import('../ui.js'), { setLang } = await import('../i18n.js');
  assert.equal(tagFromText('Food', ''), 'From category Food');
  assert.equal(tagFromText('', 'Salary'), 'From account Salary');
  assert.equal(tagFromText('Food', 'Salary'), 'From category Food and account Salary');
  const chip = tagChip(AT[0], { inherited: true, fromAccount: 'Salary' });
  assert.equal(chip.getAttribute('title'), 'From account Salary'); assert.ok(chip.classList.contains('inh'));
  assert.equal(tagChip(AT[0]).getAttribute('title'), null, 'hand-added chip has no from text');
  setLang('ar');
  try { assert.equal(tagFromText('', 'Salary'), 'من حساب Salary'); assert.equal(tagFromText('Food', 'Salary'), 'من تصنيف Food ومن حساب Salary'); } finally { setLang('en'); }
});

test('transaction detail: tag inherited from an account says "From account"', async () => {
  const row = { id: 7, source: 'sms', kind: 'charge', occurred_at: '2026-11-03T10:00:00Z', amount: 50, currency: 'EGP', amount_egp: 50, merchant_id: 'SHOP X', account_id: 'CIB:4017', category_id: 'food', tag_ids: ['t1'], inherited_tag_ids: ['t1'], edited: false, bank_values: null, hidden: false, description: null };
  await withRows({ tags: AT, v_transactions: [row], accounts: [{ id: 'CIB:4017', label: 'Salary' }], account_tags: [{ tag_id: 't1' }], category_tags: [] }, async () => {
    const d = mkDlg();
    await stubbed(t => (t === 'v_transactions' ? chain({ data: row, error: null }) : undefined), async () => { (await import('../dialogs/transaction-detail.js')).open(7); await tick(60); });
    assert.ok(d.textContent.includes('From account Salary') && !d.textContent.includes('From category'), d.textContent.slice(0, 600));
  });
});

test('settings tags: counts accounts per tag (singular and plural)', async () => {
  await withRows({ tags: AT, account_tags: [{ tag_id: 't1' }, { tag_id: 't1' }, { tag_id: 't2' }], transaction_tags: [], category_tags: [] }, async () => {
    const { box } = await mount('../screens/settings-tags.js');
    assert.ok(box.textContent.includes('2 accounts') && box.textContent.includes('1 account'), box.textContent);
  });
});

// ---- 278: what the link dialog and the transaction dialog save (made-up data) ----
const cbByLabel = (d, label) => [...d.walk()].find(e => e.classList.contains('cb') && e.querySelector('.cb-label')?.textContent === label);
const fix = (d, tag) => d.querySelectorAll(tag).forEach(e => { if (typeof e.value !== 'string') e.value = e.value == null ? '' : String(e.value); }); // the El stub has no value default
const pickIn = async (cb, text) => { press(cb.querySelector('.cb-trigger')); const o = [...cb.walk()].find(e => e.classList.contains('cb-opt') && e.textContent.includes(text)); assert.ok(o, `option ${text}`); press(o); await tick(); };
const withToast = d => { const t = new El('div'); t.id = 'toast'; body.append(t); return d; };
const writer = (table, wrote, res = { data: [{ id: 7 }], error: null }) =>
  new Proxy(realFrom(table), { get: (q, k) => (k === 'update' || k === 'insert' ? v => (wrote.push([k, v]), chain(res)) : q[k]) });

test('link dialog: category_id is the picked category; null for "Same as merchant"; insert and update', async () => {
  const wrote = [];
  const row = { merchant_id: 'SHOP X', currency: 'EGP', amount: 50 };
  await (await import('../data.js')).load(); // the dialog reads categories and merchants from the lookup cache
  await stubbed(t => (t === 'subscription_links' ? writer(t, wrote, { data: null, error: null }) : undefined), async () => {
    const lk = await import('../dialogs/subscription-link.js');
    let d = withToast(mkDlg()); lk.open({ row }); await tick(); fix(d, 'input');
    press(d.querySelector('form'), 'submit'); await tick();
    assert.equal(wrote.length, 1); assert.equal(wrote[0][0], 'insert'); assert.equal(wrote[0][1].category_id, null, 'empty choice saves null');
    assert.equal(wrote[0][1].merchant_id, 'SHOP X');
    wrote.length = 0; d = withToast(mkDlg()); lk.open({ row }); await tick(); fix(d, 'input');
    await pickIn(cbByLabel(d, 'Category'), 'Food');
    press(d.querySelector('form'), 'submit'); await tick();
    assert.equal(wrote[0][1].category_id, 'food');
    wrote.length = 0; d = withToast(mkDlg()); lk.open({ row: { ...row, link: { id: 3, name: 'Demo', amount: 50, currency: 'EGP', category_id: 'food', merchant_id: 'SHOP X' } } }); await tick(); fix(d, 'input'); fix(d, 'textarea');
    assert.equal(cbByLabel(d, 'Category').value, 'food', 'existing category preselected');
    await pickIn(cbByLabel(d, 'Category'), 'Same as');
    press(d.querySelector('form'), 'submit'); await tick();
    assert.equal(wrote[0][0], 'update'); assert.equal(wrote[0][1].category_id, null);
  });
});

test('link dialog: D8 notice when adding to a merchant with >= 1 link; D7 hint only at exactly 1', async () => {
  const row = { merchant_id: 'SHOP X', currency: 'EGP', amount: 50 }, lk = await import('../dialogs/subscription-link.js');
  await (await import('../data.js')).load();
  const txt = n => (n.textContent ?? '') + (n.children || []).map(txt).join('');
  const seen = (r, linkCount) => { const d = mkDlg(); lk.open({ row: r, linkCount }); return txt(d); };
  assert.ok(!seen(row, 0).includes('already has a subscription'), '0 links: no notice');
  assert.ok(seen(row, 1).includes('already has a subscription'), '1 link: notice');
  assert.ok(seen(row, 2).includes('already has a subscription'), '2 links: notice');
  const linked = { ...row, link: { id: 3, name: 'Demo', amount: 50, currency: 'EGP', merchant_id: 'SHOP X' } };
  assert.ok(seen(linked, 1).includes('Every charge from'), 'D7 hint at 1');
  assert.ok(!seen(linked, 2).includes('Every charge from'), 'no D7 hint at 2');
  assert.ok(!seen(null, 0).includes('already has a subscription'), 'add with no charge: no notice');
});

const TXROW = (o = {}) => ({ id: 7, source: 'sms', kind: 'charge', occurred_at: '2026-11-03T10:00:00Z', amount: 50, currency: 'EGP', amount_egp: 50, merchant_id: 'SHOP X', account_id: 'a1', category_id: 'food', tag_ids: [], inherited_tag_ids: [], edited: false, bank_values: null, hidden: false, description: null, subscription_link_id: null, subscription_link_source: 'auto', ...o });
async function txSave(row, pick) {
  const wrote = [], links = [{ id: 11, name: 'Demo Music', plan: null, logo_data: null }, { id: 12, name: 'Demo Video', plan: null, logo_data: null }];
  let out;
  await withRows({ v_transactions: [row], tags: [], account_tags: [], category_tags: [] }, async () => {
    const d = withToast(mkDlg());
    await stubbed(t => (t === 'v_transactions' ? chain({ data: row, error: null }) : t === 'subscription_links' ? chain({ data: links, error: null })
      : t === 'transactions' ? writer(t, wrote) : undefined), async () => {
      (await import('../dialogs/transaction-detail.js')).open(7); await tick(60);
      fix(d, 'input'); fix(d, 'textarea');
      if (pick) await pickIn(cbByLabel(d, 'Subscription'), pick);
      press(d.querySelector('form'), 'submit'); await tick(60);
    });
    out = { wrote, d };
  });
  return out;
}

test('transaction dialog: untouched subscription sends nothing about it', async () => {
  const { wrote } = await txSave(TXROW());
  assert.ok(wrote.every(w => !('subscription_link_source' in w[1]) && !('subscription_link_id' in w[1])), JSON.stringify(wrote));
});

test('transaction dialog: Automatic sends only source auto', async () => {
  const { wrote } = await txSave(TXROW({ subscription_link_id: 11, subscription_link_source: 'manual' }), 'Automatic');
  const v = wrote.map(w => w[1]).find(v => 'subscription_link_source' in v);
  assert.deepEqual([v.subscription_link_source, 'subscription_link_id' in v], ['auto', false]);
});

test('transaction dialog: Not a subscription sends manual and null id', async () => {
  const { wrote } = await txSave(TXROW(), 'Not a subscription');
  const v = wrote.map(w => w[1]).find(v => 'subscription_link_source' in v);
  assert.deepEqual([v.subscription_link_source, v.subscription_link_id], ['manual', null]);
});

test('transaction dialog: picking a link sends manual and its id', async () => {
  const { wrote } = await txSave(TXROW(), 'Demo Video');
  const v = wrote.map(w => w[1]).find(v => 'subscription_link_source' in v);
  assert.equal(v.subscription_link_source, 'manual'); assert.equal(Number(v.subscription_link_id), 12);
});

test('charges dialog with linkId filters by link, not by merchant, currency or amount', async () => {
  const calls = [], orig = db.from;
  db.from = table => { const q = new Proxy({}, { get: (_, k) => k === 'then' ? (ok, bad) => Promise.resolve({ data: [], error: null, count: 0 }).then(ok, bad) : (...a) => { if (table === 'v_transactions') calls.push([k, ...a]); return q; } }); return q; };
  try {
    const { open } = await import('../dialogs/subscription-charges.js');
    mkDlg(); open({ linkId: 9, merchantId: 'SHOP X', currency: 'EGP', amount: 77, shared: true, name: 'Shop' });
    await new Promise(r => setTimeout(r, 50));
    assert.ok(calls.some(c => c[0] === 'eq' && c[1] === 'subscription_link_id' && c[2] === 9));
    assert.ok(!calls.some(c => c[0] === 'eq' && ['merchant_id', 'currency', 'amount'].includes(c[1])), JSON.stringify(calls));
    calls.length = 0; mkDlg(); open({ merchantId: 'SHOP X', currency: 'EGP', amount: 77, shared: false, name: 'Shop' });
    await new Promise(r => setTimeout(r, 50));
    assert.ok(!calls.some(c => c[1] === 'subscription_link_id'), 'no linkId: no link filter');
  } finally { db.from = orig; }
});

test('combobox option logo draws an avatar (even null) and sub draws muted text', async () => {
  const { combobox } = await import('../combobox.js');
  const cb = combobox({ label: 'Link', value: 'a', searchMin: 0, options: [
    { value: 'a', label: 'Demo Music', logo: 'data:image/png;base64,AAAA', sub: 'Family' }, { value: 'b', label: 'Demo Video', logo: null }, { value: 'c', label: 'Plain' }] });
  press(cb.querySelector('.cb-trigger'));
  const [a, b, c] = [...cb.walk()].filter(e => e.classList.contains('cb-opt'));
  const has = (n, cls) => [...n.walk()].some(x => x.classList.contains(cls));
  assert.ok(has(a, 'avatar') && has(b, 'avatar'), 'logo key (even null) draws an avatar');
  assert.ok(!has(c, 'avatar'), 'no logo key: no avatar');
  assert.ok(a.textContent.includes('Family') && has(a, 'muted')); assert.ok(!has(b, 'muted'));
});

// ---- 317: Report screen (made-up rows) ----
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
const RC = [{ id: 'food', name: 'Food', name_ar: 'طعام', type: 'expense', color: 1, icon: 'food' }, { id: 'fun', name: 'Fun', name_ar: 'ترفيه', type: 'expense', color: 2, icon: 'food' },
  { id: 'pay', name: 'Pay', name_ar: 'راتب', type: 'income', color: 3, icon: 'food' }];
const RT = [{ id: 'tg1', name: 'Trip', name_ar: 'رحلة', color: 1 }, { id: 'tg2', name: 'Work', name_ar: 'عمل', color: 2 }];
const RM = [{ id: 'SHOP X', display_name: 'Shop' }, { id: 'SHOP Z', display_name: 'Zed' }];
const rx = (id, day, amt, o = {}) => ({ id, source: 'sms', kind: 'charge', occurred_at: `${day}T10:00:00Z`, month: day.slice(0, 7), amount: amt, currency: 'EGP', amount_egp: amt, spend_amount: amt,
  merchant_id: 'SHOP X', account_id: 'a1', category_id: 'food', tag_ids: [], ...o });
const RR = [rx(1, '2026-11-03', 100, { tag_ids: ['tg1'] }), rx(2, '2026-11-04', 50, { category_id: 'fun', merchant_id: 'SHOP Z', tag_ids: ['tg1', 'tg2'] }), rx(3, '2026-11-10', 25, { merchant_id: null }),
  rx(4, '2026-11-12', 500, { category_id: 'pay' }), rx(5, '2026-11-15', 30, { spend_amount: null }), rx(6, '2026-10-30', 70), rx(7, '2026-11-20', -10)];
const RP = { from: '2026-11-01', to: '2026-11-30' };
const repMount = async params => { const box = new El('main'); body.replaceChildren(box); await (await import('../screens/report.js')).render(box, params); await tick(60); return box; };
const withReport = (patch, fn) => withRows({ categories: RC, tags: RT, merchants: RM, v_transactions: RR, ...patch }, fn);
El.prototype.click ??= function () { this.dispatchEvent({ type: 'click' }); }; // the stub El has no click()
const hashes = []; history.replaceState = (_a, _b, u) => hashes.push(u);
const lastQ = () => new URLSearchParams(hashes.at(-1).split('?')[1]);
const cls = (box, c) => box.querySelectorAll(`.${c}`);
// v_transactions stub: each .range(a, b) call answers with the next page and is recorded.
const pager = pages => { const ranges = []; const q = new Proxy({}, { get: (_, k) => k === 'range' ? (a, b) => (ranges.push([a, b]), chain({ data: pages[ranges.length - 1] ?? [], error: null })) : () => q }); return { ranges, q }; };

test('report: renders KPIs, chart, three breakdowns and biggest list', async () => {
  await withReport({}, async () => {
    const box = await repMount(RP), txt = box.textContent;
    assert.equal(cls(box, 'kpi').length, 4);
    assert.ok(txt.includes('EGP 165.00'), 'total: 100 + 50 + 25 - 10 refund; income, null-amount and October rows left out');
    assert.equal(cls(box, 'kpi-v')[1].textContent, '3', 'refund is not a transaction');
    assert.equal(cls(box, 'chart').length, 1, 'trend chart card');
    assert.equal(cls(box, 'catlist').length, 3, 'category, tag, merchant breakdowns');
    for (const t of ['Spending by category', 'Spending by tag', 'Top merchants', 'Biggest transactions', 'Trip', 'Zed']) assert.ok(txt.includes(t), t);
    assert.equal(cls(box, 'lrow').length, 3, 'biggest list: purchases only');
    assert.ok(!txt.includes('Pay') && !txt.includes('No spending'), 'income category not listed');
  });
});

test('report: unfiltered total equals the v_spending sum for the same dates (isSpending + select)', async () => {
  const { select, summary } = await import('../screens/report-calc.js'), { isSpending } = await import('../screens/breakdown-calc.js');
  const cats = new Map(RC.map(c => [c.id, c]));
  const edge = [...RR, rx(8, '2026-11-30', 5), { ...rx(9, '2026-11-30', 8), occurred_at: '2026-11-30T22:30:00Z' }, { ...rx(10, '2026-10-31', 9), occurred_at: '2026-10-31T22:30:00Z' }]; // last two are Cairo 1 Dec and 1 Nov
  const want = edge.filter(r => isSpending(r, cats)).filter(r => { const d = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(r.occurred_at)); return d >= '2026-11-01' && d <= '2026-11-30'; }).reduce((s, r) => s + r.spend_amount, 0);
  const got = summary(select(edge, RP, cats), { ...RP, today: '2026-12-04' }).total;
  assert.equal(got, want); assert.equal(got, 165 + 5 + 9);
  await withReport({ v_transactions: edge }, async () => assert.ok((await repMount(RP)).textContent.includes('EGP 179.00')));
});

test('report: hash restores range and filters, unknown ids dropped, state written back', async () => {
  await withReport({}, async () => {
    const box = await repMount({ ...RP, cat: 'food,nope', tag: 'tg1,bad', merchant: 'SHOP X,ghost' });
    const q = lastQ();
    assert.deepEqual([q.get('from'), q.get('to'), q.get('cat'), q.get('tag'), q.get('merchant')], ['2026-11-01', '2026-11-30', 'food', 'tg1', 'SHOP X']);
    assert.ok(box.textContent.includes('EGP 100.00') && cls(box, 'kpi-v')[1].textContent === '1', box.textContent.slice(0, 600));
    assert.ok(!box.querySelector('.btn-ghost').hidden, 'Clear filters shown');
    const none = await repMount({ ...RP, cat: 'nope', tag: 'bad' });
    assert.ok(none.textContent.includes('EGP 165.00') && none.querySelector('.btn-ghost').hidden, 'only unknown ids: no filter');
    assert.equal(lastQ().get('cat'), null);
  });
});

test('report: a filter that matches nothing shows the empty state with a Clear button', async () => {
  await withReport({}, async () => {
    const box = await repMount({ ...RP, cat: 'fun', merchant: 'SHOP X' }); // Fun rows belong to SHOP Z
    assert.ok(box.textContent.includes('No spending in this range'), box.textContent.slice(0, 400));
    assert.equal(cls(box, 'catlist').length, 0);
    const clear = [...box.walk()].filter(e => e.tagName === 'BUTTON' && e.textContent === 'Clear filters').pop();
    press(clear); await tick(60);
    assert.ok(box.textContent.includes('EGP 165.00'), 'clearing brings the rows back');
  });
});

test('report: a bad or missing range falls back to This month', async () => {
  const first = `${cairoToday().slice(0, 7)}-01`;
  await withReport({}, async () => {
    for (const p of [{ from: '2026-11-30', to: '2026-11-01' }, { from: '2026-11-01' }, { from: 'garbage', to: '2026-11-30' }, {}]) {
      await repMount(p);
      const q = lastQ(); assert.equal(q.get('from'), first, JSON.stringify(p)); assert.ok(q.get('to') >= first && q.get('to').slice(0, 7) === first.slice(0, 7));
    }
  });
});

test('report: USD mode lists the month with no rate and leaves its rows out', async () => {
  const usd = [rx(21, '2026-11-05', 100), rx(22, '2026-10-05', 98), rx(23, '2026-09-05', 40), rx(24, '2026-09-06', 40)]; // Nov 50/usd, Oct 49/usd, Sep no rate
  await withReport({ settings: { default_currency: 'USD', features: {} }, v_transactions: usd }, async () => {
    const box = await repMount({ from: '2026-09-01', to: '2026-11-30' }), txt = box.textContent;
    assert.ok(txt.includes('No USD rate for Sep'), txt.slice(0, 300));
    assert.ok(txt.includes('2 transactions are left out'), txt.slice(0, 400));
    assert.ok(txt.includes('USD 4.00') && cls(box, 'kpi-v')[1].textContent === '2', 'only Nov and Oct counted: 2 + 2');
    assert.ok([...box.walk()].some(e => e.tagName === 'A' && e.textContent === 'Add rate'), 'Add rate link');
    assert.ok(txt.includes('Spending per month'), '3 months: by month');
  });
});

test('report: pages the read; 1000 rows then 3 are all used', async () => {
  const mk = (n, from) => Array.from({ length: n }, (_, i) => rx(from + i, `2026-11-${String(1 + ((from + i) % 28)).padStart(2, '0')}`, 1));
  const { ranges, q } = pager([mk(1000, 100), mk(3, 2000)]);
  await withReport({}, () => stubbed(t => (t === 'v_transactions' ? q : undefined), async () => {
    const box = await repMount(RP);
    assert.deepEqual(ranges, [[0, 999], [1000, 1999]]);
    assert.equal(cls(box, 'kpi-v')[1].textContent, '1003'); assert.ok(box.textContent.includes('EGP 1,003.00'), box.textContent.slice(0, 500));
  }));
});

test('report: a short first page is the only read', async () => {
  const { ranges, q } = pager([[rx(1, '2026-11-03', 5)]]);
  await withReport({}, () => stubbed(t => (t === 'v_transactions' ? q : undefined), async () => { await repMount(RP); assert.equal(ranges.length, 1); }));
});

test('report: the read selects is_spend, so an xfer_out that counts as spending is not labelled "Not an expense"', async () => {
  const selects = [];
  const q = new Proxy({}, { get: (_, k) => (k === 'select' ? c => (selects.push(c), q) : k === 'then' ? (ok, bad) => Promise.resolve({ data: RR, error: null }).then(ok, bad) : () => q) });
  await withReport({}, () => stubbed(t => (t === 'v_transactions' ? q : undefined), async () => { await repMount(RP); }));
  assert.ok(selects.length >= 1 && selects.every(c => c.split(',').includes('is_spend')), selects.join(' | '));
});

test('report: a failing read shows the error state; Try again reads again', async () => {
  let fail = true;
  await withReport({}, () => stubbed(t => (t === 'v_transactions' ? chain(fail ? { data: null, error: { message: 'down' } } : { data: RR, error: null }) : undefined), async () => {
    const box = await repMount(RP);
    assert.ok(box.textContent.includes('Could not load the report'), box.textContent.slice(0, 300));
    fail = false; press([...box.walk()].find(e => e.tagName === 'BUTTON' && e.textContent === 'Try again')); await tick(60);
    assert.ok(box.textContent.includes('EGP 165.00') && !box.textContent.includes('Could not load'));
  }));
});

test('report: changing a filter after a failed read keeps the error panel and draws no stale numbers', async () => {
  await withReport({}, () => stubbed(t => (t === 'v_transactions' ? chain({ data: null, error: { message: 'down' } }) : undefined), async () => {
    const box = await repMount({ ...RP, cat: 'food' });
    assert.ok(box.textContent.includes('Could not load the report'));
    press([...box.walk()].find(e => e.tagName === 'BUTTON' && e.textContent === 'Clear filters'));
    await tick(30);
    assert.ok(box.textContent.includes('Could not load the report') && box.textContent.includes('Try again') && !box.textContent.includes('Total spent'), box.textContent.slice(0, 300));
  }));
});

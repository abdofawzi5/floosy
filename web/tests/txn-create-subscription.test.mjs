// 295: "Create subscription for {merchant}" in the transaction dialog (294). Visibility rule, prefill, EN/AR label.
// Made-up merchants, amounts and ids only. No network: db.from is stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';

// api.js first, before any DOM stub: in a "browser" the Supabase client starts a refresh timer that keeps node alive.
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { db } = await import('../api.js');

// minimal DOM (same stub as brand-search.test.mjs)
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
  querySelectorAll(sel){ const cls=sel.startsWith('.')?sel.slice(1):null; return [...this.walk()].filter(e=> cls? e.classList.contains(cls) : e.tagName===sel.toUpperCase()); }
  querySelector(sel){ return this.querySelectorAll(sel)[0] ?? null; }
}
const body = new El('body');
globalThis.document = { body, documentElement: new El('html'), createElement: t=>new El(t), createElementNS: (_,t)=>new El(t), createTextNode: s=>new Text_(s),
  getElementById: id=>[...body.walk()].find(e=>e.attrs.id===id)??null, addEventListener(){}, removeEventListener(){} };
globalThis.addEventListener = ()=>{}; globalThis.removeEventListener = ()=>{}; globalThis.dispatchEvent = () => true;
globalThis.window = globalThis; globalThis.matchMedia = ()=>({ matches:false, addEventListener(){} });
globalThis.innerWidth=1200; globalThis.innerHeight=800;

const { invalidate } = await import('../data.js');
const { setLang } = await import('../i18n.js');

// Tables the dialog reads. Missing tables return no rows.
const ROWS = {
  categories: [{ id: 'food', name: 'Food', name_ar: 'طعام', type: 'expense', color: 1, icon: 'food' }], tags: [], accounts: [], settings: { default_currency: 'EGP', features: {} },
  v_month_rates: [], merchants: [{ id: 'DEMO SHOP', display_name: 'Demo Shop', category_id: 'food' }, { id: 'OTHER CAFE', display_name: 'Other Cafe', category_id: 'food' }],
  v_transactions: [], subscription_links: [], subscriptions: [],
};
// Filters with eq() apply to arrays. maybeSingle() returns one row, as the app reads it.
const query = table => {
  const st = { filters: [] };
  const run = () => { const all = ROWS[table] ?? []; return Array.isArray(all) ? all.filter(r => st.filters.every(([c, v]) => r[c] === v)) : all; };
  const q = new Proxy({}, { get: (_, k) => {
    if (k === 'then') return (ok, bad) => Promise.resolve({ data: run(), error: null }).then(ok, bad);
    if (k === 'eq') return (c, v) => { st.filters.push([c, v]); return q; };
    if (k === 'maybeSingle') return () => { const d = run(); return Promise.resolve({ data: Array.isArray(d) ? d[0] ?? null : d, error: null }); };
    return () => q;
  } });
  return q;
};
db.from = table => query(table);

// A made-up transaction row. Account and category are null so the dialog makes no tag queries.
const TXN = { id: 'tx1', source: 'sms', kind: 'charge', occurred_at: '2026-11-03T12:00:00Z', amount: 40, currency: 'EGP', amount_egp: 40, spend_amount: 40,
  merchant_id: 'DEMO SHOP', account_id: null, category_id: null, category_override: null, subscription_link_id: null, subscription_link_source: null,
  tag_ids: [], edited: false, bank_values: null, hidden: false, description: null, note: null, fx_rate: null, fx_source: null };
const txn = (over = {}) => ({ ...TXN, ...over });

const mkDlg = () => { const d = new El('dialog'); d.id = 'dlg'; d.open = false; d.showModal = () => { d.open = true; }; d.close = () => { d.open = false; }; body.replaceChildren(d); return d; };
const press = (el, ev = 'click') => el.dispatchEvent({ type: ev, target: el, preventDefault() {} });
const tick = (ms = 20) => new Promise(r => setTimeout(r, ms));
const byId = (d, id) => [...d.walk()].find(e => e.attrs.id === id);
const buttons = d => [...d.walk()].filter(e => e.tagName === 'BUTTON');
const subNewBtn = d => buttons(d).find(b => b.classList.contains('sub-new')) ?? null;

// Opens the transaction dialog for one row with the given links and detected subscriptions.
async function openTxn(row, { links = [], subs = [] } = {}) {
  ROWS.v_transactions = [row]; ROWS.subscription_links = links; ROWS.subscriptions = subs;
  invalidate();
  const d = mkDlg();
  await (await import('../dialogs/transaction-detail.js')).open(row.id);
  await tick();
  return d;
}

const link = (id, merchant_id, name = 'Demo Plan') => ({ id, merchant_id, name, plan: null, logo_data: null });

test.beforeEach(() => setLang('en'));
test.after(() => setLang('en'));

// ---- visibility: shown only for charge/refund/declined, non-manual, merchant with zero links ----
for (const kind of ['charge', 'refund', 'declined']) {
  test(`create button shows for a ${kind} with a merchant and zero links`, async () => {
    const d = await openTxn(txn({ kind }));
    assert.ok(subNewBtn(d), `no button for ${kind}`);
  });
}

test('create button hides once the merchant has one link', async () => {
  const d = await openTxn(txn(), { links: [link('l1', 'DEMO SHOP')] });
  assert.equal(subNewBtn(d), null);
});

test('create button hides with two or more links for the merchant', async () => {
  const d = await openTxn(txn(), { links: [link('l1', 'DEMO SHOP'), link('l2', 'DEMO SHOP', 'Demo Plan 2')] });
  assert.equal(subNewBtn(d), null);
});

test('create button still shows when links belong to another merchant only', async () => {
  const d = await openTxn(txn(), { links: [link('l9', 'OTHER CAFE')] });
  assert.ok(subNewBtn(d), 'zero links for this merchant');
});

test('create button hidden for a manual row, even with zero links', async () => {
  const d = await openTxn(txn({ source: 'manual', kind: 'charge' }));
  assert.equal(subNewBtn(d), null);
  assert.equal(buttons(d).some(b => b.textContent.includes('Create subscription')), false);
});

for (const kind of ['atm', 'xfer_out', 'xfer_in', 'salary', 'card_payment']) {
  test(`create button hidden for kind ${kind}`, async () => {
    const d = await openTxn(txn({ kind }));
    assert.equal(subNewBtn(d), null);
  });
}

test('create button hidden when the row has no merchant', async () => {
  const d = await openTxn(txn({ merchant_id: null }));
  assert.equal(subNewBtn(d), null);
});

// ---- label: EN and AR both carry the merchant name ----
test('label reads "Create subscription for {merchant}" in English', async () => {
  const d = await openTxn(txn());
  assert.equal(subNewBtn(d).textContent, 'Create subscription for Demo Shop');
});

test('label carries the merchant name in Arabic', async () => {
  setLang('ar');
  const d = await openTxn(txn());
  const text = subNewBtn(d)?.textContent ?? '';
  assert.ok(text.includes('إنشاء اشتراك لـ'), text);
  assert.ok(text.includes('Demo Shop'), text);
});

// ---- prefill: detected subscriptions row vs merchant-only ----
test('prefill from a detected row: price, currency and cycle state come from it, name from the merchant', async () => {
  const det = { id: 's1', merchant_id: 'DEMO SHOP', amount: 12.5, currency: 'USD', cycle: 'Monthly', last_charge: '2026-11-01' };
  const d = await openTxn(txn({ currency: 'USD', amount: 12.5, fx_rate: 50, amount_egp: 625, fx_source: 'api' }), { subs: [det] });
  press(subNewBtn(d)); await tick();
  assert.equal(String(byId(d, 'sl-price').value), '12.5', 'price from the detected row');
  assert.equal(byId(d, 'sl-name').value, 'Demo Shop', 'name from the merchant');
  const cur = [...d.walk()].filter(e => e.classList.contains('raw') && e.textContent === 'USD');
  assert.equal(cur.length, 1, 'currency shown as fixed text from the detected row');
  // The detected option (value '') names the row's cycle and is the one pressed by default.
  const detCycle = buttons(d).find(b => b.textContent === 'Use the detected cycle (Monthly)');
  assert.ok(detCycle, 'detected option shows the cycle');
  assert.equal(detCycle.getAttribute('aria-pressed'), 'true');
  assert.ok([...d.walk()].some(e => e.textContent.includes('Filled from the detected subscription')), 'source notice');
});

test('detected option falls back to the plain label when the row has no known cycle', async () => {
  const det = { id: 's2', merchant_id: 'DEMO SHOP', amount: 12.5, currency: 'EGP', cycle: null, last_charge: '2026-11-01' };
  const d = await openTxn(txn(), { subs: [det] });
  press(subNewBtn(d)); await tick();
  const plain = buttons(d).find(b => b.textContent === 'Use the detected cycle');
  assert.ok(plain, 'plain label when no cycle is known');
  assert.equal(plain.getAttribute('aria-pressed'), 'true');
});

test('prefill without a detected row: name and currency from the transaction, price and cycle empty', async () => {
  const d = await openTxn(txn({ currency: 'USD', amount: 9, fx_rate: 50, amount_egp: 450, fx_source: 'api' }));
  press(subNewBtn(d)); await tick();
  assert.equal(byId(d, 'sl-name').value, 'Demo Shop', 'name from the merchant');
  assert.equal(byId(d, 'sl-price').value, '', 'price left empty');
  const usd = buttons(d).find(b => b.textContent === 'USD');
  assert.ok(usd, 'currency choice shown');
  assert.equal(usd.getAttribute('aria-pressed'), 'true', 'currency from the transaction');
  assert.equal(buttons(d).some(b => b.textContent === 'Use the detected cycle'), false, 'no detected cycle option');
  assert.ok([...d.walk()].some(e => e.textContent.includes('No subscription was detected for Demo Shop')), 'merchant-only notice');
});

test('prefill without a detected row defaults currency to EGP for an EGP transaction', async () => {
  const d = await openTxn(txn());
  press(subNewBtn(d)); await tick();
  const egp = buttons(d).find(b => b.textContent === 'EGP');
  assert.equal(egp?.getAttribute('aria-pressed'), 'true');
});

test('prefill in Arabic: merchant name still in the name field', async () => {
  setLang('ar');
  const d = await openTxn(txn());
  press(subNewBtn(d)); await tick();
  assert.equal(byId(d, 'sl-name').value, 'Demo Shop');
});

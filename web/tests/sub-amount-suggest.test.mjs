// 323: Review card H "Looks like {app}?" writes and dialog flow. Made-up merchants, apps and amounts. db.from is stubbed and records every call.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem() {} };
const { db } = await import('../api.js');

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
  addEventListener(t,f,o){ (this.ls[t]??=[]).push(o?.once ? e => { this.ls[t]=this.ls[t].filter(x=>x!==w); f(e); } : f); const w=this.ls[t].at(-1); } removeEventListener(){} dispatchEvent(e){ [...(this.ls[e.type]??[])].forEach(f=>f(e)); return true; }
  focus(){} showPopover(){} hidePopover(){} scrollIntoView(){} getBoundingClientRect(){ return {left:0,right:0,top:0,bottom:0,width:0,height:0}; }
  *walk(){ for(const c of this.childNodes) if(c instanceof El){ yield c; yield* c.walk(); } }
  querySelectorAll(sel){ const cls=sel.startsWith('.')?sel.slice(1):null; return [...this.walk()].filter(e=> cls? e.classList.contains(cls) : e.tagName===sel.toUpperCase()); }
  querySelector(sel){ return this.querySelectorAll(sel)[0] ?? null; }
}
const body = new El('body');
globalThis.document = { body, documentElement: new El('html'), createElement: t=>new El(t), createElementNS: (_,t)=>new El(t), createTextNode: s=>new Text_(s),
  getElementById: id=>[...body.walk()].find(e=>e.attrs.id===id)??null, addEventListener(){}, removeEventListener(){} };
let changed = 0;
globalThis.addEventListener = ()=>{}; globalThis.removeEventListener = ()=>{}; globalThis.dispatchEvent = e => { if (e.type === 'floosy:data-changed') changed++; return true; };
globalThis.window = globalThis; globalThis.matchMedia = ()=>({ matches:false, addEventListener(){} });
globalThis.innerWidth=1200; globalThis.innerHeight=800;

const { invalidate, load } = await import('../data.js');
const { setLang } = await import('../i18n.js');
const { suggestCard } = await import('../screens/sub-amount-suggest.js');
const { loadMissing, missingCards } = await import('../screens/review-missing.js');
const { badgeCount } = await import('../screens/review-missing-calc.js');

const ROWS = {
  categories: [], tags: [], accounts: [], settings: { default_currency: 'EGP', features: {} }, v_month_rates: [], fx_rates: [], subscriptions: [], v_review: [],
  merchants: [{ id: 'SHARED BILL', display_name: 'Shared Bill', category_id: null }],
  subscription_links: [], v_transactions: [],
};
const calls = [];
let insertId = 'new1', failTx = false;
db.from = table => {
  const rec = { table, ops: [] };
  const q = new Proxy({}, { get: (_, k) => {
    if (k === 'then') return (ok, bad) => { calls.push(rec); const isIns = rec.ops.some(o => o[0] === 'insert'), d = ROWS[table];
      return Promise.resolve({ data: isIns ? { id: insertId } : (typeof d === 'function' ? d(rec) : (d ?? [])), error: failTx && table === 'transactions' ? { message: 'x' } : null }).then(ok, bad); };
    return (...a) => { rec.ops.push([k, ...a]); return q; };
  } });
  return q;
};
const writes = () => calls.filter(c => c.table === 'transactions');
const opOf = (c, name) => c.ops.find(o => o[0] === name);

const mkDlg = () => { const d = new El('dialog'); d.id = 'dlg'; d.open = false; d.showModal = () => { d.open = true; }; d.close = () => { if (!d.open) return; d.open = false; d.dispatchEvent({ type: 'close' }); }; return d; };
const toastEl = () => { const e = new El('div'); e.id = 'toast'; return e; };
const press = el => el.dispatchEvent({ type: 'click', target: el, preventDefault() {} });
const tick = (ms = 20) => new Promise(r => setTimeout(r, ms));
const buttons = n => [...n.walk()].filter(e => e.tagName === 'BUTTON');
const btn = (n, text) => buttons(n).find(b => b.textContent === text);
const byId = (n, id) => [...n.walk()].find(e => e.attrs.id === id);

const LINKS = [
  { id: 'l1', merchant_id: 'SHARED BILL', name: 'App One', plan: null, currency: 'EGP', amount: 42.99, logo_data: null },
  { id: 'l2', merchant_id: 'SHARED BILL', name: 'App Two', plan: null, currency: 'EGP', amount: 99, logo_data: null },
];
const TX = [
  { id: 't1', merchant_id: 'SHARED BILL', occurred_at: '2026-10-05T10:00:00Z', currency: 'EGP', amount: 42.99, kind: 'charge', subscription_link_id: null, subscription_link_source: 'auto' },
  { id: 't2', merchant_id: 'SHARED BILL', occurred_at: '2026-11-05T10:00:00Z', currency: 'EGP', amount: 42.99, kind: 'charge', subscription_link_id: null, subscription_link_source: 'auto' },
];
const SUGG = [{ link: LINKS[0], txIds: ['t1', 't2'], count: 2, first: TX[0].occurred_at, last: TX[1].occurred_at, linkCount: 2 }];

// Mounts the card with a fresh page: #dlg, #toast, calls cleared.
async function mount() {
  ROWS.subscription_links = LINKS; ROWS.v_transactions = TX; invalidate(); await load();
  const dlg = mkDlg(), toast = toastEl(); body.replaceChildren(dlg, toast);
  const card = suggestCard(SUGG); body.append(card);
  calls.length = 0; changed = 0;
  return { card, dlg, toast };
}
const GUARD = c => assert.deepEqual([opOf(c, 'eq'), opOf(c, 'is')], [['eq', 'subscription_link_source', 'auto'], ['is', 'subscription_link_id', null]]);

test.beforeEach(() => setLang('en'));
test.after(() => setLang('en'));

test('card shows the app, the charge line and both buttons', async () => {
  const { card } = await mount();
  const txt = card.textContent;
  assert.ok(txt.includes('Looks like App One?'), txt);
  assert.ok(txt.includes('2 charges'), txt);
  assert.ok(btn(card, 'Yes, link') && btn(card, 'Not this'));
  assert.equal(writes().length, 0, 'render writes nothing');
});

test('Confirm updates ids with the link id, manual source and the auto/null guard', async () => {
  const { card, toast } = await mount();
  press(btn(card, 'Yes, link')); await tick();
  const w = writes(); assert.equal(w.length, 1);
  assert.deepEqual(opOf(w[0], 'update')[1], { subscription_link_id: 'l1', subscription_link_source: 'manual' });
  assert.deepEqual(opOf(w[0], 'in'), ['in', 'id', ['t1', 't2']]);
  GUARD(w[0]);
  assert.equal(changed, 1);
  assert.ok(toast.textContent.includes('Linked 2 charges to App One'), toast.textContent);
});

test('Not this asks the follow-up and writes nothing yet', async () => {
  const { card, dlg } = await mount();
  press(btn(card, 'Not this')); await tick();
  assert.ok(dlg.open);
  assert.ok(dlg.textContent.includes('What are these charges?'), dlg.textContent);
  assert.ok(btn(dlg, 'Cancel') && btn(dlg, 'Continue'));
  assert.equal(writes().length, 0);
});

test('follow-up Cancel writes nothing', async () => {
  const { card, dlg } = await mount();
  press(btn(card, 'Not this')); await tick();
  press(btn(dlg, 'Cancel')); await tick();
  assert.equal(writes().length, 0); assert.equal(changed, 0);
});

test('follow-up Continue without an answer shows an error and writes nothing', async () => {
  const { card, dlg } = await mount();
  press(btn(card, 'Not this')); await tick();
  const form = [...dlg.walk()].find(e => e.tagName === 'FORM');
  await form.dispatchEvent({ type: 'submit', preventDefault() {} }); await tick();
  assert.ok(dlg.textContent.includes('Pick one answer.'), dlg.textContent);
  assert.equal(writes().length, 0);
});

const answer = async (dlg, label) => {
  press(btn(dlg, label));
  const form = [...dlg.walk()].find(e => e.tagName === 'FORM');
  await form.dispatchEvent({ type: 'submit', preventDefault() {} }); await tick(40);
};

test('answer (b) normal transaction sends null + manual with the guard', async () => {
  const { card, dlg, toast } = await mount();
  press(btn(card, 'Not this')); await tick();
  await answer(dlg, 'Just a normal transaction');
  const w = writes(); assert.equal(w.length, 1);
  assert.deepEqual(opOf(w[0], 'update')[1], { subscription_link_id: null, subscription_link_source: 'manual' });
  assert.deepEqual(opOf(w[0], 'in'), ['in', 'id', ['t1', 't2']]);
  GUARD(w[0]);
  assert.ok(toast.textContent.includes('2 charges marked as normal transactions'), toast.textContent);
});

test('answer (a) opens the link dialog prefilled; saving sends the new id + manual with the guard', async () => {
  const { card, dlg, toast } = await mount();
  press(btn(card, 'Not this')); await tick();
  await answer(dlg, "It's a new subscription"); await tick(40);
  assert.equal(writes().length, 0, 'nothing written before the link dialog closes');
  assert.ok(byId(dlg, 'sl-price'), 'link dialog is open');
  assert.equal(String(byId(dlg, 'sl-price').value), '42.99', 'price prefilled');
  byId(dlg, 'sl-name').value = 'App Three'; byId(dlg, 'sl-price').value = '42.99'; // the stub keeps the prefilled number, a real input gives a string
  const form = [...dlg.walk()].find(e => e.tagName === 'FORM');
  calls.length = 0;
  await form.dispatchEvent({ type: 'submit', preventDefault() {} }); await tick(60);
  assert.ok(calls.some(c => c.table === 'subscription_links' && opOf(c, 'insert')), 'link created');
  const w = writes(); assert.equal(w.length, 1);
  assert.deepEqual(opOf(w[0], 'update')[1], { subscription_link_id: 'new1', subscription_link_source: 'manual' });
  assert.deepEqual(opOf(w[0], 'in'), ['in', 'id', ['t1', 't2']]);
  GUARD(w[0]);
  assert.ok(toast.textContent.includes('Created App Three and linked 2 charges'), toast.textContent);
});

test('answer (a) then closing the link dialog without saving writes nothing', async () => {
  const { card, dlg } = await mount();
  press(btn(card, 'Not this')); await tick();
  await answer(dlg, "It's a new subscription"); await tick(40);
  assert.ok(byId(dlg, 'sl-price'));
  dlg.close(); await tick(40);
  assert.equal(writes().length, 0);
});

test('Arabic: card title and plural toast render', async () => {
  setLang('ar');
  const { card, toast } = await mount();
  assert.ok(card.textContent.includes('هل هذا App One؟'), card.textContent);
  press(card.querySelectorAll('button').find(b => b.classList.contains('btn-primary'))); await tick();
  assert.ok(toast.textContent.includes('تم ربط خصمين بـ App One'), toast.textContent);
});

// ---- Review wiring: card H only when there are suggestions, and it never counts in the badge ----
test('loadMissing adds card H when a multi-link merchant has a unique-price charge; badge ignores it', async () => {
  ROWS.subscription_links = LINKS; ROWS.v_transactions = TX; invalidate();
  const m = await loadMissing();
  const h = m.groups.find(g => g.case === 'H');
  assert.ok(h, m.groups.map(g => g.case).join());
  assert.equal(h.items.length, 1); assert.equal(h.items[0].linkCount, 2);
  assert.equal(badgeCount(m.groups), badgeCount(m.groups.filter(g => g.case !== 'H')));
  body.replaceChildren(mkDlg(), toastEl());
  const cards = missingCards(m.groups.filter(g => g.case === 'H'));
  assert.equal(cards.length, 1); assert.ok(cards[0].textContent.includes('Looks like App One?'));
});

test('card H read only asks for charges from 2025-01-01', async () => {
  ROWS.subscription_links = LINKS; ROWS.v_transactions = TX; invalidate(); calls.length = 0;
  await loadMissing();
  const q = calls.find(c => c.table === 'v_transactions' && c.ops.some(o => o[0] === 'in' && o[1] === 'merchant_id'));
  assert.ok(q.ops.some(o => o[0] === 'gte' && o[1] === 'occurred_at' && o[2] === '2025-01-01T00:00:00+02:00'));
});

test('no card H and no transactions request when no merchant has 2+ links', async () => {
  ROWS.subscription_links = [LINKS[0]]; ROWS.v_transactions = TX; invalidate(); calls.length = 0;
  const m = await loadMissing();
  assert.equal(m.groups.some(g => g.case === 'H'), false);
  assert.equal(calls.some(c => c.ops.some(o => o[0] === 'in' && o[1] === 'merchant_id')), false, 'no suggestions query');
});

test('no card H when no charge matches a price', async () => {
  ROWS.subscription_links = LINKS; ROWS.v_transactions = [{ ...TX[0], amount: 7 }]; invalidate();
  const m = await loadMissing();
  assert.equal(m.groups.some(g => g.case === 'H'), false);
});

// ---- review fixes: paging, focus after a write ----
test('candidate read pages with range() until a short page', async () => {
  ROWS.subscription_links = LINKS; invalidate();
  const pages = [];
  ROWS.v_transactions = rec => { const r = rec.ops.find(o => o[0] === 'range'); if (!r) return []; pages.push(r.slice(1)); return pages.length === 1 ? Array.from({ length: 1000 }, (_, i) => ({ ...TX[0], id: `p${i}` })) : [TX[1]]; };
  const m = await loadMissing();
  ROWS.v_transactions = TX;
  assert.deepEqual(pages, [[0, 999], [1000, 1999]]);
  assert.equal(m.groups.find(g => g.case === 'H').items[0].count, 1001);
});

test('failed write: error toast, nothing changes, focus returns to that Confirm', async () => {
  const { card, toast } = await mount();
  const yes = btn(card, 'Yes, link'); let focused = false; yes.focus = () => { focused = true; };
  failTx = true; press(yes); await tick(); failTx = false;
  assert.ok(toast.textContent.includes('Could not save'), toast.textContent);
  assert.equal(changed, 0); assert.ok(focused); assert.equal(yes.disabled, false);
});

test('after the item goes, focus the Confirm that took its place', async () => {
  const { card } = await mount();
  press(btn(card, 'Yes, link')); await tick();
  body.removeChild(card);
  const next = suggestCard(SUGG); body.append(next);
  let focused = false; next.querySelectorAll('.sa-yes')[0].focus = () => { focused = true; };
  await tick(250);
  assert.ok(focused);
});

test('after the last item goes, focus the page title', async () => {
  const { card } = await mount();
  const h1 = new El('h1'); body.append(h1); let focused = false; h1.focus = () => { focused = true; };
  press(btn(card, 'Yes, link')); await tick();
  body.removeChild(card);
  await tick(1500);
  assert.ok(focused); assert.equal(h1.tabIndex, -1);
});

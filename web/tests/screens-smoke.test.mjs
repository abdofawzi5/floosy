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
  settings: { default_currency: 'EGP', features: { checkin: true } }, v_month_rates: [], merchants: [{ id: 'SHOP X', display_name: 'Shop' }],
  v_monthly_totals: [{ month: '2026-11', tx_count: 3, spent_egp: 300, card_egp: 300 }],
  v_spending: [{ occurred_at: '2026-11-03T10:00:00Z', spend_amount: 100, currency: 'EGP', category_id: 'food' }],
  v_monthly_summary: [], v_review: [],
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

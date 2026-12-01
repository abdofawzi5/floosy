// 290: Find app (brand-search.js + link dialog wiring). Made-up names/domains, no network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// A second copy of brand-search.js / config.js ("?on") gets a client ID; the plain copy keeps the real empty one.
registerHooks({
  resolve(spec, ctx, next) {
    const r = next(spec, ctx);
    return ctx.parentURL?.includes('?on') && /(config|brand-search)\.js$/.test(spec) ? { ...r, url: r.url.split('?')[0] + '?on' } : r;
  },
  load(url, ctx, next) {
    return url.endsWith('/config.js?on') ? { format: 'module', shortCircuit: true, source: "export const BRANDFETCH_CLIENT_ID = 'test-client';" } : next(url, ctx);
  },
});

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
globalThis.addEventListener = ()=>{}; globalThis.removeEventListener = ()=>{};
globalThis.window = globalThis; globalThis.matchMedia = ()=>({ matches:false, addEventListener(){} });
globalThis.innerWidth=1200; globalThis.innerHeight=800;

const off = await import('../brand-search.js');
const on = await import('../brand-search.js?on');
const realFetch = globalThis.fetch;
let calls = [];
const stub = (impl) => { calls = []; globalThis.fetch = (...a) => { calls.push(a); return impl(...a); }; };
const reply = (status, data) => () => Promise.resolve({ status, ok: status >= 200 && status < 300, json: async () => data });
const nofetch = () => { throw new Error('fetch must not be called'); };

test('searchQuery', () => {
  const q = on.searchQuery;
  assert.equal(q('Demo Music 1234'), 'Demo Music');
  assert.equal(q('Demo 12 Music 34 5'), 'Demo 12 Music');
  assert.equal(q('1234 5678'), '1234 5678', 'only digit tokens: trimmed text');
  assert.equal(q('   '), ''); assert.equal(q(''), ''); assert.equal(q(null), ''); assert.equal(q(undefined), '');
  assert.equal(q('  تطبيق تجريبي 99 '), 'تطبيق تجريبي');
  assert.equal(q('a'.repeat(200)).length, 80);
  assert.equal(q(`${'a'.repeat(100)} 12`).length, 80);
});

test('findBrands: empty client ID is off and never fetches', async () => {
  stub(nofetch);
  assert.deepEqual(await off.findBrands('Demo'), { error: 'off' });
  assert.equal(calls.length, 0);
});

test('findBrands: empty query gives none without fetching', async () => {
  stub(nofetch);
  assert.deepEqual(await on.findBrands('  '), { error: 'none' });
});

test('findBrands: validates, dedupes, caps at 8, drops icon; URL encoded, credentials omitted', async () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ name: `App ${i}`, domain: `app${i}.example.com`, icon: 'http://x/i.png' }));
  stub(reply(200, [{ name: 'Demo', domain: 'DEMO.example.com', icon: 'x' }, { name: 'Dup', domain: 'demo.example.com' },
    { name: 'Bad', domain: 'not a domain' }, { name: 'Bad2', domain: 'https://x.com' }, { name: 'NoDom' }, null, ...many]));
  const r = await on.findBrands('Demo & Co/? 99');
  assert.equal(r.results.length, 8);
  assert.deepEqual(r.results[0], { name: 'Demo', domain: 'demo.example.com' });
  assert.ok(r.results.every(x => Object.keys(x).join() === 'name,domain' && !/\s|https/.test(x.domain)));
  assert.equal(new Set(r.results.map(x => x.domain)).size, 8);
  const [url, opts] = calls[0];
  assert.equal(url, 'https://api.brandfetch.io/v2/search/Demo%20%26%20Co%2F%3F?c=test-client');
  assert.equal(opts.credentials, 'omit'); assert.equal(opts.referrerPolicy, 'no-referrer'); assert.ok(opts.signal);
});

test('findBrands: error mapping', async () => {
  stub(reply(200, [])); assert.deepEqual(await on.findBrands('Demo'), { error: 'none' });
  stub(reply(200, { not: 'array' })); assert.deepEqual(await on.findBrands('Demo'), { error: 'none' });
  stub(reply(200, [{ name: 'x', domain: 'bad' }])); assert.deepEqual(await on.findBrands('Demo'), { error: 'none' });
  stub(reply(429, null)); assert.deepEqual(await on.findBrands('Demo'), { error: 'rate' });
  stub(reply(500, null)); assert.deepEqual(await on.findBrands('Demo'), { error: 'network' });
  stub(() => Promise.reject(new TypeError('offline'))); assert.deepEqual(await on.findBrands('Demo'), { error: 'network' });
  stub(() => Promise.reject(new DOMException('x', 'AbortError'))); assert.deepEqual(await on.findBrands('Demo'), { error: 'timeout' });
  stub(() => Promise.reject(new DOMException('x', 'TimeoutError'))); assert.deepEqual(await on.findBrands('Demo'), { error: 'timeout' });
  stub(() => Promise.resolve({ status: 200, ok: true, json: async () => { throw new SyntaxError('bad json'); } })); assert.deepEqual(await on.findBrands('Demo'), { error: 'network' });
});

// ---- dialog wiring ----
const mkDlg = () => { const d = new El('dialog'); d.id = 'dlg'; d.open = false; d.showModal = () => { d.open = true; }; d.close = () => { d.open = false; }; body.replaceChildren(d); const t = new El('div'); t.id = 'toast'; body.append(t); return d; };
const press = (el, ev = 'click') => el.dispatchEvent({ type: ev, target: el, preventDefault() {} });
const tick = (ms = 20) => new Promise(r => setTimeout(r, ms));
const fix = (d, tag) => d.querySelectorAll(tag).forEach(e => { if (typeof e.value !== 'string') e.value = e.value == null ? '' : String(e.value); });
const byId = (d, id) => [...d.walk()].find(e => e.attrs.id === id);
const findBtn = d => d.querySelectorAll('button').find(b => b.textContent === 'Find app');
const ROWS = { categories: [], tags: [], accounts: [], settings: { default_currency: 'EGP', features: {} }, merchants: [], v_month_rates: [] };
db.from = table => { const res = { data: ROWS[table] ?? [], error: null }; const q = new Proxy({}, { get: (_, k) => (k === 'then' ? (ok, bad) => Promise.resolve(res).then(ok, bad) : () => q) }); return q; };
await (await import('../data.js')).load();

test('dialog: no client ID means no Find app button, and opening never calls fetch', async () => {
  stub(nofetch);
  const lk = await import('../dialogs/subscription-link.js');
  const d = mkDlg(); lk.open({ row: null }); await tick(); fix(d, 'input');
  assert.equal(findBtn(d), undefined);
  assert.equal(calls.length, 0);
});

test('dialog: with client ID, open and typing never fetch; Find then pick fills name and website', async () => {
  stub(reply(200, [{ name: 'Demo Music', domain: 'demomusic.example.com' }, { name: 'Demo Video', domain: 'demovideo.example.com' }]));
  const lk = await import('../dialogs/subscription-link.js?on');
  const d = mkDlg(); lk.open({ row: null }); await tick(); fix(d, 'input');
  const btn = findBtn(d); assert.ok(btn, 'button rendered');
  const name = byId(d, 'sl-name'), dom = byId(d, 'sl-dom');
  name.value = 'Demo Mus 4242'; press(name, 'input');
  assert.equal(calls.length, 0, 'typing sends nothing');
  press(btn); await tick();
  assert.equal(calls.length, 1);
  assert.ok(calls[0][0].includes('/Demo%20Mus?'), 'query strips trailing digits');
  const rows = d.querySelectorAll('li'); assert.equal(rows.length, 2);
  const useBtn = d.querySelectorAll('button').find(b => (b.attrs['aria-label'] ?? '').includes('Demo Video'));
  assert.ok(useBtn); press(useBtn);
  assert.equal(name.value, 'Demo Video'); assert.equal(dom.value, 'demovideo.example.com');
  assert.equal(calls.length, 1);
});

test('dialog: empty name shows the hint and does not fetch', async () => {
  stub(nofetch);
  const lk = await import('../dialogs/subscription-link.js?on');
  const d = mkDlg(); lk.open({ row: null }); await tick(); fix(d, 'input');
  press(findBtn(d)); await tick();
  assert.ok(d.textContent.includes('Type the app name first'));
});

test.after(() => { globalThis.fetch = realFetch; });

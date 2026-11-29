// Lazy Lucide library (web/vendor/lucide/icons.json). Fetched once, same-origin; a failed fetch is retried on the next call.
export const NAME_RE = /^[a-z0-9-]{1,48}$/;
// Old stored names that differ from the Lucide name, so the picker can find and mark them.
export const ALIASES = { cart: 'shopping-cart', bag: 'shopping-bag', sub: 'repeat', card: 'credit-card', home: 'house', terminal: 'square-terminal', phone: 'smartphone' };

let pending = null;
export function loadLibrary() {
  if (!pending) {
    pending = fetch(new URL('./vendor/lucide/icons.json', import.meta.url))
      .then(r => { if (!r.ok) throw new Error(`icons ${r.status}`); return r.json(); })
      .catch(e => { pending = null; throw e; });
  }
  return pending;
}

export const libName = key => (typeof key === 'string' && NAME_RE.test(key) ? (Object.hasOwn(ALIASES, key) ? ALIASES[key] : key) : null);

// Name prefix first, then name contains, then tag match; each group alphabetical. Empty query: none.
export function searchIcons(lib, query, limit = 60) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const pre = [], sub = [], tag = [];
  for (const name of Object.keys(lib).sort()) {
    if (name.startsWith(q)) pre.push(name);
    else if (name.includes(q)) sub.push(name);
    else if ((lib[name].t || []).some(t => t.toLowerCase().includes(q))) tag.push(name);
  }
  return [...pre, ...sub, ...tag].slice(0, limit);
}

if (typeof process !== 'undefined' && process.argv[1] && process.argv[1].endsWith('icon-lib.js')) {
  const assert = (await import('node:assert')).strict;
  const lib = { 'shopping-cart': { n: [], t: ['trolley', 'store'] }, cart: { n: [], t: [] }, 'baggage-claim': { n: [], t: ['airport'] }, bag: { n: [], t: ['shop'] }, 'store-front': { n: [], t: [] } };
  assert.deepEqual(searchIcons(lib, 'cart'), ['cart', 'shopping-cart']);
  assert.deepEqual(searchIcons(lib, 'TROLLEY'), ['shopping-cart']);
  assert.deepEqual(searchIcons(lib, 'store'), ['store-front', 'shopping-cart']);
  assert.deepEqual(searchIcons(lib, 'a', 2).length, 2);
  assert.deepEqual(searchIcons(lib, '  '), []);
  assert.equal(libName('cart'), 'shopping-cart');
  assert.equal(libName('plane'), 'plane');
  assert.equal(libName('constructor'), 'constructor');
  assert.equal(libName('toString'), null);
  for (const bad of ['<script>', '', null, 'A', 'x'.repeat(49)]) assert.equal(libName(bad), null);
  console.log('icon-lib selfcheck ok');
}

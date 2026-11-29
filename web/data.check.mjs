// data.js needs a browser (addEventListener, CDN), so run the merchantName source against a fake cache.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('./data.js', import.meta.url), 'utf8').match(/export const merchantName[^;]*;/s)[0].replace('export ', '');
const check = (cache) => new Function('cache', `${src}; return merchantName;`)(cache);
const m = check({ merchants: [{ id: 'a', display_name: ' Shop A ' }, { id: 'b', display_name: null }, { id: 'c', display_name: '  ' }] });
assert.equal(m('a'), 'Shop A'); assert.equal(m('b'), 'b'); assert.equal(m('c'), 'c');
assert.equal(m('zzz'), 'zzz'); assert.equal(m(''), ''); assert.equal(m(null), '');
assert.equal(check(null)('x'), 'x'); // before load()
console.log('data ok');

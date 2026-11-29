import assert from 'node:assert/strict';
import { isHex, contrast, warnings } from './color-utils.js';
assert(isHex('#a1B2c3') && !isHex('a1b2c3') && !isHex('#abc') && !isHex(null));
assert(Math.abs(contrast('#000000', '#ffffff') - 21) < 0.01);
assert.deepEqual(warnings('#FAFAFA').codes, ['pale']);
assert.deepEqual(warnings('#ffd24a').codes, ['pale']); // 1.44:1, between the old 1.5 and the 3:1 bar
assert.deepEqual(warnings('#7a3fd0').codes, ['dark']);
assert.deepEqual(warnings('#0A1814').codes, ['dark']);
assert.deepEqual(warnings('#2a78d6', ['#2a78d6']), { codes: ['close'], closeTo: '#2a78d6' });
assert.equal(warnings('#2a78d6', ['#3a7bd5']).closeTo, '#3a7bd5'); // distance < 40
assert.deepEqual(warnings('#2a78d6', ['#4a98f6']).codes, []); // distance ~55
assert.deepEqual(warnings('#2a78d6', ['#cc3333']), { codes: [], closeTo: null });
assert.deepEqual(warnings('bad'), { codes: [], closeTo: null });
console.log('color-utils ok');

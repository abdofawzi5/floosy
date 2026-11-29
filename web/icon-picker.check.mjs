// node web/icon-picker.check.mjs — pure roving-index maths (DOM modules are stubbed just enough to import).
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: {} };
globalThis.window = { dispatchEvent() {}, addEventListener() {} };
globalThis.addEventListener = () => {};
const { nextIndex } = await import('./dialogs/icon-picker.js');
assert.equal(nextIndex(0, 'ArrowRight', 10, 4, false), 1);
assert.equal(nextIndex(0, 'ArrowRight', 10, 4, true), -1);
assert.equal(nextIndex(3, 'ArrowLeft', 10, 4, true), 4);
assert.equal(nextIndex(2, 'ArrowDown', 10, 4, false), 6);
assert.equal(nextIndex(8, 'ArrowDown', 10, 4, false), -1);
assert.equal(nextIndex(5, 'ArrowUp', 10, 4, false), 1);
assert.equal(nextIndex(5, 'Home', 10, 4, false), 0);
assert.equal(nextIndex(5, 'End', 10, 4, false), 9);
assert.equal(nextIndex(5, 'x', 10, 4, false), -1);
console.log('icon-picker check ok');
process.exit(0);

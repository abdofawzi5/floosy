// 221: WCAG contrast of the semantic text/background token pairs in tokens.css, light and dark. Text pairs need 4.5:1 (AA); borders 3:1.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../tokens.css'), 'utf8');
// Variables of the block whose selector line is `sel` (first match); `[data-theme="light"]` is a full light set, `:root` after SEMANTIC the default.
const block = (sel, from = 0) => {
  const i = css.indexOf(sel + ' {', from); assert.ok(i >= 0, `no block ${sel}`);
  const body = css.slice(i, css.indexOf('}', i));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map(m => [m[1], m[2]]));
};
const light = { ...block(':root', css.indexOf('=== SEMANTIC')), ...block('[data-theme="light"]') };
const dark = { ...light, ...block('[data-theme="dark"]') };

const lum = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const BG = ['--color-background', '--color-surface', '--color-surface-sunken'];
const TEXT = ['--color-text', '--color-text-muted', '--color-primary', '--color-success', '--color-warning', '--color-error', '--color-info', '--color-accent-text'];
const PAIRS = [...TEXT.flatMap(f => BG.map(b => [f, b, 4.5])), ['--color-on-primary', '--color-primary', 4.5], ['--color-primary', '--color-primary-tint', 4.5], ['--color-text', '--color-primary-tint', 4.5],
  ['--color-border-strong', '--color-surface', 3], ['--color-border-strong', '--color-background', 3]];

test('contrast: tokens parsed', () => { assert.equal(light['--color-text'], '#17302B'); assert.equal(dark['--color-text'], '#EDF3F0'); });
for (const [name, set] of [['light', light], ['dark', dark]]) {
  for (const [fg, bg, min] of PAIRS) {
    test(`contrast ${name}: ${fg} on ${bg} >= ${min}`, () => {
      assert.ok(set[fg] && set[bg], `missing token ${fg} or ${bg}`);
      const r = ratio(set[fg], set[bg]);
      assert.ok(r >= min, `${set[fg]} on ${set[bg]} = ${r.toFixed(2)}:1`);
    });
  }
}

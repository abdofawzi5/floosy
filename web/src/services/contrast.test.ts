// WCAG contrast of the semantic text/background token pairs in tokens.css, light and dark. Text pairs need 4.5:1 (AA); borders 3:1.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contrast } from './color';

const css = readFileSync(resolve(import.meta.dirname, '../../tokens.css'), 'utf8');

// Variables of the block whose selector line is `sel` (first match at or after `from`).
const block = (sel: string, from = 0): Record<string, string> => {
  const i = css.indexOf(`${sel} {`, from);
  const body = i < 0 ? '' : css.slice(i, css.indexOf('}', i));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
};
const light = { ...block(':root', css.indexOf('=== SEMANTIC')), ...block('[data-theme="light"]') };
const dark = { ...light, ...block('[data-theme="dark"]') };

const BG = ['--color-background', '--color-surface', '--color-surface-sunken'];
const TEXT = ['--color-text', '--color-text-muted', '--color-primary', '--color-success', '--color-warning', '--color-error', '--color-info', '--color-accent-text'];
const PAIRS: [string, string, number][] = [
  ...TEXT.flatMap((f): [string, string, number][] => BG.map((b): [string, string, number] => [f, b, 4.5])),
  ['--color-on-primary', '--color-primary', 4.5], ['--color-primary', '--color-primary-tint', 4.5], ['--color-text', '--color-primary-tint', 4.5],
  ['--color-border-strong', '--color-surface', 3], ['--color-border-strong', '--color-background', 3],
];
const CASES = (['light', 'dark'] as const).flatMap((theme) => PAIRS.map(([fg, bg, min]): [string, string, string, number] => [theme, fg, bg, min]));

test('tokens parsed: light text colour', () => {
  // Arrange
  const token = '--color-text';

  // Act
  const value = light[token];

  // Assert
  expect(value).toBe('#17302B');
});

test('tokens parsed: dark text colour', () => {
  // Arrange
  const token = '--color-text';

  // Act
  const value = dark[token];

  // Assert
  expect(value).toBe('#EDF3F0');
});

test.each(CASES)('contrast %s: %s on %s meets its minimum', (theme, fg, bg, min) => {
  // Arrange
  const set = theme === 'light' ? light : dark;
  const [a, b] = [set[fg], set[bg]];

  // Act
  const ratio = a && b ? contrast(a, b) : 0; // 0 fails the check when a token is missing

  // Assert
  expect(ratio).toBeGreaterThanOrEqual(min);
});

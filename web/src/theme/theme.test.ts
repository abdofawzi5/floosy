import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createAppTheme } from './createAppTheme';
import { tokens } from './tokens';

const srcDir = join(import.meta.dirname, '..');
const themeFiles = readdirSync(import.meta.dirname).filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.test.ts') && !f.endsWith('.d.ts'));

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

test('light palette primary equals --color-primary', () => {
  // Arrange
  const theme = createAppTheme('light', 'ltr');

  // Act
  const main = theme.colorSchemes.light?.palette.primary.main;

  // Assert
  expect(main).toBe(tokens.light['color-primary']);
});

test('dark palette background equals the dark --color-background', () => {
  // Arrange
  const theme = createAppTheme('light', 'ltr');

  // Act
  const paper = theme.colorSchemes.dark?.palette.background.default;

  // Assert
  expect(paper).toBe(tokens.dark['color-background']);
});

test('dark chart palette follows the dark --pal tokens', () => {
  // Arrange
  const theme = createAppTheme('dark', 'ltr');

  // Act
  const chart = theme.colorSchemes.dark?.palette.chart;

  // Assert
  expect(chart?.[0]).toBe(tokens.dark['pal-1']);
});

test('motion durations are parsed from the tokens', () => {
  // Arrange
  const theme = createAppTheme('light', 'ltr');

  // Act
  const base = theme.transitions.duration.standard;

  // Assert
  expect(base).toBe(200);
});

test('no colour literal in src/theme', () => {
  // Arrange
  const sources = themeFiles.map((f) => readFileSync(join(import.meta.dirname, f), 'utf8'));

  // Act
  const offenders = sources.filter((s) => /#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(s));

  // Assert
  expect(offenders).toEqual([]);
});

test('no colour literal in any component file', () => {
  // Arrange
  const files = walk(srcDir).filter((f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx'));

  // Act
  const offenders = files.filter((f) => /#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(readFileSync(f, 'utf8')));

  // Assert
  expect(offenders).toEqual([]);
});

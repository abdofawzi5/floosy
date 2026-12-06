import type { Category } from '../types/domain';
import { budgetState, donutSlices, ranked } from './chartCategoryCalc';

const cat = (id: string, monthly_budget_egp: number | null): Category => ({ id, color: null, color_hex: null, disabled: false, icon: 'x', monthly_budget_egp, name: id, name_ar: null, type: 'expense' });

test.each([
  ['over budget', 150, 100, { kind: 'over', diff: 50 }],
  ['exactly on budget', 100, 100, { kind: 'of', diff: 0 }],
  ['under budget', 50, 100, { kind: 'of', diff: 0 }],
  ['no budget (null)', 5, null, { kind: 'none', diff: 0 }],
  ['no budget (0)', 5, 0, { kind: 'none', diff: 0 }],
])('budgetState: %s', (_name, spent, budget, expected) => {
  // Arrange
  // (args from the table)

  // Act
  const result = budgetState(spent, budget);

  // Assert
  expect(result).toEqual(expected);
});

describe('ranked', () => {
  const cats = [cat('a', 100), cat('b', null)];
  const summary = [{ category_id: 'b', spent_egp: '5' }, { category_id: 'a', spent_egp: '150' }, { category_id: null, spent_egp: '-3' }, { category_id: 'x', spent_egp: '20' }];

  test('drops non-positive and sorts largest first', () => {
    // Arrange
    const input = summary;

    // Act
    const r = ranked(input, cats);

    // Assert
    expect(r.map((x) => x.id)).toEqual(['a', 'x', 'b']);
  });

  test('maps the category budget', () => {
    // Arrange
    const input = summary;

    // Act
    const r = ranked(input, cats);

    // Assert
    expect(r[0]?.budget).toBe(100);
  });

  test('an unknown category id has no category', () => {
    // Arrange
    const input = summary;

    // Act
    const r = ranked(input, cats);

    // Assert
    expect(r[1]?.cat).toBeNull();
  });

  test('a category without a budget has budget null', () => {
    // Arrange
    const input = summary;

    // Act
    const r = ranked(input, cats);

    // Assert
    expect(r[2]?.budget).toBeNull();
  });

  test('a null category id is ranked as uncategorised', () => {
    // Arrange
    const input = [{ category_id: null, spent_egp: 9 }];

    // Act
    const r = ranked(input, cats);

    // Assert
    expect(r[0]?.id).toBe('uncategorised');
  });
});

describe('donutSlices', () => {
  const sum = (a: { p: number }[]) => a.reduce((x, s) => x + s.p, 0);
  const small = [{ id: 'a', v: 50 }, { id: 'b', v: 30 }, { id: 'c', v: 18 }, { id: 'd', v: 1 }, { id: 'e', v: 1 }];
  const nine = Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, v: 10 - i * 0.5 }));

  test('shares under 3% are grouped into Other', () => {
    // Arrange
    const items = small;

    // Act
    const d = donutSlices(items);

    // Assert
    expect(d.slices.map((s) => s.id)).toEqual(['a', 'b', 'c', 'other']);
  });

  test('Other lists the grouped ids', () => {
    // Arrange
    const items = small;

    // Act
    const d = donutSlices(items);

    // Assert
    expect(d.slices[3]?.other).toEqual(['d', 'e']);
  });

  test('percents sum to 100', () => {
    // Arrange
    const items = small;

    // Act
    const d = donutSlices(items);

    // Assert
    expect(sum(d.slices)).toBe(100);
  });

  test('3 or more slices draw a chart', () => {
    // Arrange
    const items = small;

    // Act
    const d = donutSlices(items);

    // Assert
    expect(d.chart).toBe(true);
  });

  test('more than 7 named slices: 7 named plus Other', () => {
    // Arrange
    const items = nine;

    // Act
    const d = donutSlices(items);

    // Assert
    expect(d.slices).toHaveLength(8);
  });

  test('the 8th and 9th go into Other', () => {
    // Arrange
    const items = nine;

    // Act
    const d = donutSlices(items);

    // Assert
    expect(d.slices[7]?.other).toHaveLength(2);
  });

  test('percents of nine items sum to 100', () => {
    // Arrange
    const items = nine;

    // Act
    const d = donutSlices(items);

    // Assert
    expect(sum(d.slices)).toBe(100);
  });

  test('a lone 8th slice at or above 3% is not hidden in Other', () => {
    // Arrange
    const items = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, v: 10 }));

    // Act
    const d = donutSlices(items);

    // Assert
    expect(d.slices.some((s) => s.id === 'other')).toBe(false);
  });

  test('fewer than 3 slices is a list only', () => {
    // Arrange
    const items = [{ id: 'a', v: 70 }, { id: 'b', v: 30 }];

    // Act
    const d = donutSlices(items);

    // Assert
    expect(d.chart).toBe(false);
  });

  test('no items give an empty donut', () => {
    // Arrange
    const items: { id: string; v: number }[] = [];

    // Act
    const d = donutSlices(items);

    // Assert
    expect(d).toEqual({ slices: [], total: 0, chart: false });
  });

  test('a zero total gives no chart', () => {
    // Arrange
    const items = [{ id: 'a', v: 0 }];

    // Act
    const d = donutSlices(items);

    // Assert
    expect(d.chart).toBe(false);
  });
});

import { heat, startOffset } from './heatmapCalc';

describe('startOffset', () => {
  test('a month starting on Sunday is column 6 (Monday-first)', () => {
    // Arrange
    const month = '2026-11';
    // Act
    const n = startOffset(month);
    // Assert
    expect(n).toBe(6);
  });

  test('a month starting on Monday is column 0', () => {
    // Arrange
    const month = '2026-06';
    // Act
    const n = startOffset(month);
    // Assert
    expect(n).toBe(0);
  });
});

describe('heat', () => {
  test('no days gives an empty result', () => {
    // Arrange
    const spent: number[] = [];
    // Act
    const h = heat(spent, 0);
    // Assert
    expect(h).toEqual({ levels: [], cuts: [], now: 0, longest: 0 });
  });

  test('a month with no spend up to today has a streak of today', () => {
    // Arrange
    const spent = Array<number>(30).fill(0);
    // Act
    const h = heat(spent, 10);
    // Assert
    expect(h.now).toBe(10);
  });

  test('a month with no spend has only level 0', () => {
    // Arrange
    const spent = Array<number>(30).fill(0);
    // Act
    const h = heat(spent, 10);
    // Assert
    expect(h.levels.every(l => l === 0)).toBe(true);
  });

  test('spending today resets the current streak to 0', () => {
    // Arrange
    const spent = [50, 0, 0, 0, 100, 0, 0, 200, 0, 300];
    // Act
    const h = heat(spent, 10);
    // Assert
    expect(h.now).toBe(0);
  });

  test('the longest streak is the longest run of zero days', () => {
    // Arrange
    const spent = [50, 0, 0, 0, 100, 0, 0, 200, 0, 300];
    // Act
    const h = heat(spent, 10);
    // Assert
    expect(h.longest).toBe(3);
  });
});

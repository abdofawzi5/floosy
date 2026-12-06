import { describe, expect, it } from 'vitest';
import { activeLinks, freeColor, parseBudget } from './categoryFormCalc';

describe('categoryFormCalc', () => {
  it('empty budget means no budget', () => {
    // Arrange
    const raw = '  ';
    // Act
    const out = parseBudget(raw);
    // Assert
    expect(out).toBeNull();
  });

  it('a budget with a thousands comma parses', () => {
    // Arrange
    const raw = '5,000.50';
    // Act
    const out = parseBudget(raw);
    // Assert
    expect(out).toBe(5000.5);
  });

  it('zero budget is invalid', () => {
    // Arrange
    const raw = '0';
    // Act
    const out = parseBudget(raw);
    // Assert
    expect(out).toBeUndefined();
  });

  it('a link that ended today is not active', () => {
    // Arrange
    const links = [{ until: '2026-01-10' }, { until: null }];
    // Act
    const out = activeLinks(links, '2026-01-10');
    // Assert
    expect(out).toEqual([{ until: null }]);
  });

  it('the first unused preset is chosen', () => {
    // Arrange
    const used = [0, 1, null];
    // Act
    const out = freeColor(used);
    // Assert
    expect(out).toBe(2);
  });
});

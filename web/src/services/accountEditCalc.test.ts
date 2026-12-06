import { describe, expect, it } from 'vitest';
import { parseLabel, sameLabel, tagDiff } from './accountEditCalc';

describe('parseLabel', () => {
  it('clears the label when it equals the default name', () => {
    // Arrange / Act
    const r = parseLabel(' Cash ', 'Cash');
    // Assert
    expect(r).toEqual({ ok: true, label: null });
  });
  it('rejects a name over 60 characters', () => {
    // Arrange / Act
    const r = parseLabel('x'.repeat(61), 'Cash');
    // Assert
    expect(r).toEqual({ ok: false });
  });
  it('rejects control characters', () => {
    // Arrange / Act
    const r = parseLabel('a\u0007b', 'Cash');
    // Assert
    expect(r).toEqual({ ok: false });
  });
  it('keeps a trimmed custom name', () => {
    // Arrange / Act
    const r = parseLabel('  Salary  ', 'Cash');
    // Assert
    expect(r).toEqual({ ok: true, label: 'Salary' });
  });
});

describe('sameLabel', () => {
  it('treats empty and null as the same', () => {
    // Arrange / Act
    const same = sameLabel('  ', null);
    // Assert
    expect(same).toBe(true);
  });
});

describe('tagDiff', () => {
  it('lists added and removed tag ids', () => {
    // Arrange / Act
    const d = tagDiff(['a', 'b'], new Set(['b', 'c']));
    // Assert
    expect(d).toEqual({ add: ['c'], del: ['a'] });
  });
});

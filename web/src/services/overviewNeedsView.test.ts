import { describe, expect, it } from 'vitest';
import { needsView } from './overviewNeedsView';
import type { Category } from '../types/domain';

const row = { month: '2026-02', foreign_pending_count: 2, foreign_pending: { USD: 12.5 } };
const base = { review: 3, row, month: '2026-02', today: '2026-02-20', k: 1, lang: 'en' as const, history: null, categories: [] as Category[] };

describe('needsView', () => {
  it('lists review first, then charges waiting for a rate', () => {
    // Arrange / Act
    const rows = needsView(base);
    // Assert
    expect(rows.map((r) => r.kind)).toEqual(['review', 'pending']);
  });

  it('writes each pending currency with its amount', () => {
    // Arrange / Act
    const [, pending] = needsView(base);
    // Assert
    expect(pending).toEqual({ kind: 'pending', count: 2, amounts: 'USD 12.50' });
  });

  it('shows nothing when there is nothing to look at', () => {
    // Arrange / Act
    const rows = needsView({ ...base, review: 0, row: { month: '2026-02' } });
    // Assert
    expect(rows).toEqual([]);
  });
});

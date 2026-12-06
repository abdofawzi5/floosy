import { describe, expect, it } from 'vitest';
import { letterMonths, letterView, promptView, shownInsights, usdRows } from './overviewInsightsBView';

const w = { start: '2026-02-07', end: '2026-02-13', next: '2026-02-20' };

describe('shownInsights', () => {
  it('keeps the first two flagged cards in page order', () => {
    // Arrange
    const flags = { worth_it: true, letter: true, checkin: true } as const;
    // Act
    const out = shownInsights(flags, false);
    // Assert
    expect(out).toEqual(['checkin', 'letter']);
  });
  it('gives the place of a hidden left-today card to the next one', () => {
    // Arrange
    const flags = { left_today: true, fees: true, heatmap: true } as const;
    // Act
    const out = shownInsights(flags, true);
    // Assert
    expect(out).toEqual(['heatmap', 'fees']);
  });
});

describe('letterMonths', () => {
  it('lists 12 months ending at the given one', () => {
    // Arrange / Act
    const out = letterMonths('2026-02');
    // Assert
    expect(out[0]).toBe('2025-03');
  });
});

describe('letterView', () => {
  it('says the month is not over when nothing is stored for it', () => {
    // Arrange / Act
    const v = letterView([], 'en', '2026-02', '2026-02');
    // Assert
    expect(v.kind).toBe('open');
  });
  it('falls back to the other language and marks it as not translated', () => {
    // Arrange
    const rows = [{ lang: 'ar', body: 'a\n\nb', created_at: '2026-02-01T00:00:00Z' }];
    // Act
    const v = letterView(rows, 'en', '2026-01', '2026-02');
    // Assert
    expect(v).toMatchObject({ kind: 'text', translated: true, paragraphs: ['a', 'b'] });
  });
});

describe('usdRows', () => {
  it('converts at the month rate and flags a missing one', () => {
    // Arrange
    const totals = [{ month: '2026-02', spent_egp: 100 }, { month: '2026-01', spent_egp: 50 }];
    const rates = [{ month: '2026-02', egp_per_usd: 50, estimated: false, rate_month: '2026-02' }];
    // Act
    const out = usdRows(totals, rates).map((r) => [r.usd, r.state]);
    // Assert
    expect(out).toEqual([[2, 'none'], [null, 'missing']]);
  });
});

describe('promptView', () => {
  it('is done once this week was finished', () => {
    // Arrange / Act
    const v = promptView(5, ['2026-02-07'], w, 0);
    // Assert
    expect(v.kind).toBe('done');
  });
  it('resumes with the cards left', () => {
    // Arrange / Act
    const v = promptView(5, [], w, 2);
    // Assert
    expect(v).toMatchObject({ kind: 'due', left: 3, resume: true });
  });
  it('has nothing to check on an empty week', () => {
    // Arrange / Act
    const v = promptView(0, [], w, 0);
    // Assert
    expect(v.kind).toBe('none');
  });
});

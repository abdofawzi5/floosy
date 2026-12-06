import { anyFilter, parseReportParams, reportHash, txLink, type KnownIds } from './reportParams';

const known: KnownIds = { cat: new Set(['food']), tag: new Set(['trip']), merchant: new Set(['shop']) };
const today = '2026-11-15';

describe('parseReportParams', () => {
  it('a bad range falls back to this month', () => {
    // Arrange
    const params = { from: '2026-11-10', to: '2026-11-01' };
    // Act
    const s = parseReportParams(params, today, known);
    // Assert
    expect(s).toMatchObject({ from: '2026-11-01', to: today });
  });

  it('unknown ids are dropped', () => {
    // Arrange
    const params = { from: '2026-11-01', to: '2026-11-05', cat: 'food,ghost' };
    // Act
    const s = parseReportParams(params, today, known);
    // Assert
    expect(s.cat).toEqual(['food']);
  });
});

describe('reportHash', () => {
  it('writes ids comma separated and omits empty lists', () => {
    // Arrange
    const s = { from: '2026-11-01', to: '2026-11-05', cat: ['a', 'b'], tag: [], merchant: [] };
    // Act
    const h = reportHash(s);
    // Assert
    expect(h).toBe('#report?from=2026-11-01&to=2026-11-05&cat=a,b');
  });
});

describe('txLink', () => {
  it('carries a filter only when exactly one id is picked', () => {
    // Arrange
    const s = { from: '2026-11-01', to: '2026-11-05', cat: ['a', 'b'], tag: ['t'], merchant: [] };
    // Act
    const link = txLink(s);
    // Assert
    expect(link).toBe('#transactions?month=2026-11&tag=t');
  });
});

describe('anyFilter', () => {
  it('is false with no ids', () => {
    // Arrange
    const s = { from: 'a', to: 'b', cat: [], tag: [], merchant: [] };
    // Act
    const any = anyFilter(s);
    // Assert
    expect(any).toBe(false);
  });
});

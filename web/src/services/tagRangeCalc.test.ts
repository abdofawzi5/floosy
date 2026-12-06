import { days, fmtRange, overlapping, rangeError, status, validDay } from './tagRangeCalc';

describe('validDay', () => {
  test.each([
    ['a leap day', '2028-02-29', true],
    ['a non-leap 29 Feb', '2026-02-29', false],
    ['unpadded', '2026-2-1', false],
    ['null', null, false],
  ])('%s', (_label, input, expected) => {
    // Arrange
    const day = input;
    // Act
    const v = validDay(day);
    // Assert
    expect(v).toBe(expected);
  });
});

describe('rangeError', () => {
  test.each([
    ['both empty is fine', '', '', ''],
    ['only since', '2026-11-05', '', 'both'],
    ['only until', '', '2026-11-05', 'both'],
    ['an impossible date', '2026-02-30', '2026-03-01', 'invalid'],
    ['until before since', '2026-11-10', '2026-11-05', 'order'],
    ['a one-day range is fine', '2026-11-05', '2026-11-05', ''],
  ])('%s', (_label, since, until, expected) => {
    // Arrange
    const range = { since, until };
    // Act
    const e = rangeError(range.since, range.until);
    // Assert
    expect(e).toBe(expected);
  });
});

describe('days', () => {
  test.each([
    ['inclusive', '2026-11-05', '2026-11-10', 6],
    ['one day', '2026-11-05', '2026-11-05', 1],
    ['across a year', '2026-12-30', '2027-01-02', 4],
  ])('%s', (_label, since, until, expected) => {
    // Arrange
    const range = { since, until };
    // Act
    const n = days(range.since, range.until);
    // Assert
    expect(n).toBe(expected);
  });
});

describe('status', () => {
  const r = { since: '2026-11-05', until: '2026-11-10' };

  test.each([
    ['the day before', '2026-11-04', 'upcoming'],
    ['the first day', '2026-11-05', 'now'],
    ['the last day', '2026-11-10', 'now'],
    ['the day after', '2026-11-11', 'past'],
  ])('%s', (_label, today, expected) => {
    // Arrange
    const range = r;
    // Act
    const s = status(range, today);
    // Assert
    expect(s).toBe(expected);
  });
});

describe('overlapping', () => {
  const rs = [
    { tag_id: 'a', since: '2026-11-08', until: '2026-11-09' },
    { tag_id: 'b', since: '2026-11-11', until: '2026-11-12' },
    { tag_id: 'me', since: '2026-11-01', until: '2026-11-30' },
  ];

  test('lists other tags inside the range, not itself', () => {
    // Arrange
    const ranges = rs;
    // Act
    const out = overlapping(ranges, 'me', '2026-11-05', '2026-11-10').map(x => x.tag_id);
    // Assert
    expect(out).toEqual(['a']);
  });

  test('touching ends overlap', () => {
    // Arrange
    const ranges = rs;
    // Act
    const out = overlapping(ranges, 'x', '2026-11-10', '2026-11-11').map(x => x.tag_id);
    // Assert
    expect(out).toEqual(['b', 'me']);
  });
});

describe('fmtRange', () => {
  test.each([
    ['same month', '2026-11-05', '2026-11-10', '5 – 10 Nov'],
    ['one day', '2026-11-05', '2026-11-05', '5 Nov'],
    ['across years', '2026-12-28', '2027-01-03', '28 Dec – 3 Jan 2027'],
    ['another year', '2025-11-05', '2025-11-10', '5 – 10 Nov 2025'],
  ])('%s', (_label, since, until, expected) => {
    // Arrange
    const today = '2026-11-29';
    // Act
    const text = fmtRange(since, until, 'en', today);
    // Assert
    expect(text).toBe(expected);
  });

  test('Arabic still uses Latin digits', () => {
    // Arrange
    const today = '2026-11-29';
    // Act
    const text = fmtRange('2026-11-05', '2026-11-10', 'ar', today);
    // Assert
    expect(text).not.toMatch(/[٠-٩]/);
  });
});

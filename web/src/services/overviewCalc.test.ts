import type { Rate, Subscription, SubscriptionLink } from '../types/domain';
import { convert, dayTotals, daysIn, delta, kpis, left, rateNotice, renewalsToCome, steadyForecast, totals } from './overviewCalc';
import { paceLine } from './chartTrendCalc';

describe('totals', () => {
  test('numeric columns come through', () => {
    // Arrange
    const row = { spent_egp: 10.5, card_egp: null };

    // Act
    const t = totals(row);

    // Assert
    expect(t.spent).toBe(10.5);
  });

  test('a null column becomes 0', () => {
    // Arrange
    const row = { spent_egp: 10.5, card_egp: null };

    // Act
    const t = totals(row);

    // Assert
    expect(t.card).toBe(0);
  });

  test('foreign pending map is kept per currency', () => {
    // Arrange
    const row = { foreign_pending: { USD: 5 } };

    // Act
    const t = totals(row);

    // Assert
    expect(t.pending).toEqual({ USD: 5 });
  });

  test('null foreign pending is an empty map', () => {
    // Arrange
    const row = { foreign_pending: null };

    // Act
    const t = totals(row);

    // Assert
    expect(t.pending).toEqual({});
  });

  test('non-numeric pending entries are dropped at the boundary', () => {
    // Arrange
    const row = { foreign_pending: { USD: 5, EUR: 'x' } };

    // Act
    const t = totals(row);

    // Assert
    expect(t.pending).toEqual({ USD: 5 });
  });

  test('an array as pending is ignored', () => {
    // Arrange
    const row = { foreign_pending: [1, 2] };

    // Act
    const t = totals(row);

    // Assert
    expect(t.pending).toEqual({});
  });

  test('no row never gives NaN', () => {
    // Arrange
    const noRow = undefined;

    // Act
    const t = totals(noRow);

    // Assert
    expect(Object.values(t).filter((v) => typeof v === 'number' && Number.isNaN(v))).toEqual([]);
  });
});

test.each([
  ['up', 110, 100, 10],
  ['down', 90, 100, -10],
  ['previous 0', 5, 0, null],
  ['previous null', 5, null, null],
  ['current 0', 0, 100, -100],
])('delta %s', (_name, cur, prev, expected) => {
  // Arrange
  // (args from the table)

  // Act
  const result = delta(cur, prev);

  // Assert
  expect(result).toBe(expected);
});

test('left is salary minus spent, negative when over', () => {
  // Arrange
  const [salary, spent] = [100, 130];

  // Act
  const result = left(salary, spent);

  // Assert
  expect(result).toBe(-30);
});

test.each([
  ['divides by the rate', 100, 50, 2],
  ['null rate', 100, null, null],
  ['zero rate', 100, 0, null],
])('convert %s', (_name, egp, rate, expected) => {
  // Arrange
  // (args from the table)

  // Act
  const result = convert(egp, rate);

  // Assert
  expect(result).toBe(expected);
});

const rateRow = (egp_per_usd: number | null, estimated: boolean): Pick<Rate, 'egp_per_usd' | 'estimated'> => ({ egp_per_usd, estimated });

test.each([
  ['no row', undefined, 'missing'],
  ['null rate', rateRow(null, false), 'missing'],
  ['estimated', rateRow(50, true), 'estimated'],
  ['real', rateRow(50, false), 'none'],
] as const)('rateNotice %s is %s', (_name, row, expected) => {
  // Arrange
  // (row from the table)

  // Act
  const result = rateNotice(row);

  // Assert
  expect(result).toBe(expected);
});

test.each([
  ['2026-02', 28],
  ['2028-02', 29],
  ['2026-12', 31],
])('daysIn(%s) is %i', (month, expected) => {
  // Arrange
  // (month from the table)

  // Act
  const result = daysIn(month);

  // Assert
  expect(result).toBe(expected);
});

describe('dayTotals', () => {
  const same = [{ occurred_at: '2026-11-03T10:00:00Z', spend_amount: 5 }, { occurred_at: '2026-11-03T12:00:00Z', spend_amount: 2 }];

  test('has one entry per day of the month', () => {
    // Arrange
    const rows = same;

    // Act
    const d = dayTotals(rows, '2026-11');

    // Assert
    expect(d).toHaveLength(30);
  });

  test('sums rows of the same day', () => {
    // Arrange
    const rows = same;

    // Act
    const d = dayTotals(rows, '2026-11');

    // Assert
    expect(d[2]?.spent_egp).toBe(7);
  });

  test('22:30Z on the 3rd is already the 4th in Cairo', () => {
    // Arrange
    const rows = [{ occurred_at: '2026-11-03T22:30:00Z', spend_amount: 4 }];

    // Act
    const d = dayTotals(rows, '2026-11');

    // Assert
    expect(d[3]?.spent_egp).toBe(4);
  });

  test('a pending row (null amount) adds nothing', () => {
    // Arrange
    const rows = [{ occurred_at: '2026-11-03T10:00:00Z', spend_amount: null }];

    // Act
    const d = dayTotals(rows, '2026-11');

    // Assert
    expect(d[2]?.spent_egp).toBe(0);
  });

  test('a row without a time is skipped', () => {
    // Arrange
    const rows = [{ occurred_at: null, spend_amount: 9 }];

    // Act
    const d = dayTotals(rows, '2026-11');

    // Assert
    expect(d.reduce((a, x) => a + x.spent_egp, 0)).toBe(0);
  });
});

describe('kpis', () => {
  test('current month divides by the day so far', () => {
    // Arrange
    const row = { spent_egp: 140, salary_egp: 5000, tx_count: 7, subscriptions_egp: 30, installments_egp: 90 };

    // Act
    const k = kpis({ row, prev: { subscriptions_egp: 50, installments_egp: 50 }, month: '2026-11', today: '2026-11-14' });

    // Assert
    expect(k).toEqual({ salary: 5000, perDay: 10, days: 14, txCount: 7, fixed: 120, subs: 30, inst: 90, fixedChange: 20 });
  });

  test('closed month divides by the days in the month', () => {
    // Arrange
    const row = { spent_egp: 300 };

    // Act
    const k = kpis({ row, prev: null, month: '2026-11', today: '2026-12-04' });

    // Assert
    expect([k.perDay, k.days]).toEqual([10, 30]);
  });

  test('no previous month means no fixed change', () => {
    // Arrange
    const row = { spent_egp: 300 };

    // Act
    const k = kpis({ row, prev: null, month: '2026-11', today: '2026-12-04' });

    // Assert
    expect(k.fixedChange).toBeNull();
  });

  test('empty month and no previous month', () => {
    // Arrange
    const input = { row: undefined, prev: undefined, month: '2026-11', today: '2026-11-01' };

    // Act
    const k = kpis(input);

    // Assert
    expect(k).toEqual({ salary: null, perDay: 0, days: 1, txCount: 0, fixed: 0, subs: 0, inst: 0, fixedChange: null });
  });

  test('previous month without fixed spend never divides by 0', () => {
    // Arrange
    const input = { row: {}, prev: {}, month: '2026-11', today: '2026-11-05' };

    // Act
    const k = kpis(input);

    // Assert
    expect(k.fixedChange).toBeNull();
  });

  test('a future month has no per-day figure', () => {
    // Arrange
    const input = { row: { spent_egp: 5 }, month: '2027-01', today: '2026-11-05' };

    // Act
    const k = kpis(input);

    // Assert
    expect(k.perDay).toBeNull();
  });
});

describe('steadyForecast', () => {
  const prev = { spent: 18000, fixed: 3000, days: 30 }; // 500 a day

  test('day 18 value', () => {
    // Arrange
    const input = { spent: 14860, fixed: 4620, day: 18, daysInMonth: 30, toCome: 740, prev };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect(f?.value).toBeCloseTo(22426.67, 2);
  });

  test('day 18 rate', () => {
    // Arrange
    const input = { spent: 14860, fixed: 4620, day: 18, daysInMonth: 30, toCome: 740, prev };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect(f?.rate).toBeCloseTo(568.89, 2);
  });

  test('day 18 is not early pace and has 12 days left', () => {
    // Arrange
    const input = { spent: 14860, fixed: 4620, day: 18, daysInMonth: 30, toCome: 740, prev };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect([f?.earlyPace, f?.parts.daysLeft]).toEqual([false, 12]);
  });

  test('day 4 uses last month pace for the value', () => {
    // Arrange
    const input = { spent: 4900, fixed: 4000, day: 4, daysInMonth: 30, toCome: 2260, prev };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect(f?.value).toBeCloseTo(20160, 2);
  });

  test('day 4 uses last month pace for the rate', () => {
    // Arrange
    const input = { spent: 4900, fixed: 4000, day: 4, daysInMonth: 30, toCome: 2260, prev };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect([f?.rate, f?.earlyPace]).toEqual([500, true]);
  });

  test('day under 7 without last month falls back to this month', () => {
    // Arrange
    const input = { spent: 1000, fixed: 400, day: 3, daysInMonth: 30, toCome: 0, prev: null };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect([f?.rate, f?.earlyPace, f?.value]).toEqual([200, false, 1000 + 200 * 27]);
  });

  test('last month with zero spend is not used', () => {
    // Arrange
    const input = { spent: 1000, fixed: 400, day: 3, daysInMonth: 30, toCome: 0, prev: { spent: 0, fixed: 0, days: 30 } };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect(f?.earlyPace).toBe(false);
  });

  test('last month with no days is not used', () => {
    // Arrange
    const input = { spent: 100, fixed: 0, day: 3, daysInMonth: 30, toCome: 0, prev: { spent: 500, fixed: 0, days: 0 } };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect(f?.earlyPace).toBe(false);
  });

  test('day 7 uses this month, not last month', () => {
    // Arrange
    const input = { spent: 7000, fixed: 0, day: 7, daysInMonth: 30, toCome: 0, prev };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect([f?.earlyPace, f?.rate]).toEqual([false, 1000]);
  });

  test.each([
    ['a closed month (day past the end)', 31],
    ['day 0', 0],
  ])('no forecast for %s', (_name, day) => {
    // Arrange
    const input = { spent: 5, fixed: 0, day, daysInMonth: 30, toCome: 0 };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect(f).toBeNull();
  });

  test('fixed above spent floors the rate at 0', () => {
    // Arrange
    const input = { spent: 100, fixed: 500, day: 10, daysInMonth: 30, toCome: 0 };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect(f?.rate).toBe(0);
  });

  test('the value is never below spent', () => {
    // Arrange
    const input = { spent: 100, fixed: 500, day: 10, daysInMonth: 30, toCome: 0 };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect(f?.value).toBe(100);
  });

  test('on the last day the value is spent plus toCome', () => {
    // Arrange
    const input = { spent: 900, fixed: 100, day: 30, daysInMonth: 30, toCome: 50 };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect(f?.value).toBe(950);
  });

  test('on the last day nothing is left to project', () => {
    // Arrange
    const input = { spent: 900, fixed: 100, day: 30, daysInMonth: 30, toCome: 50 };

    // Act
    const f = steadyForecast(input);

    // Assert
    expect(f?.parts.rest).toBe(0);
  });
});

describe('renewalsToCome', () => {
  const sub = (o: Partial<Subscription> = {}): Subscription => ({
    id: 'sub-1', account_id: null, amount: 100, charges: 3, currency: 'EGP', cycle: 'Monthly', first_charge: '2026-08-20', last_charge: '2026-10-20',
    merchant_id: 'STREAMLY', monthly_cost: 100, next_renewal: '2026-11-20', per_cycle: 1, previous_price: null, status: 'Active', updated_at: '2026-11-01T00:00:00Z', ...o,
  });
  const link = (o: Partial<SubscriptionLink> = {}): SubscriptionLink => ({
    id: 1, amount: 100, app_domain: null, category_id: null, currency: 'EGP', cycle: null, logo_checked_at: null, logo_data: null,
    merchant_id: 'STREAMLY', name: 'Streamly Plus', next_renewal: '2026-11-25', note: null, plan: null, updated_at: '2026-11-01T00:00:00Z', ...o,
  });
  const run = (subs: Subscription[], links: SubscriptionLink[] = [], rate: number | null = 50) => renewalsToCome(subs, links, '2026-11-18', '2026-11-30', rate);
  const usd = sub({ merchant_id: 'CLOUDCO', currency: 'USD', amount: 9.99 });

  test('a renewal inside the window counts', () => {
    // Arrange
    const subs = [sub()];

    // Act
    const r = run(subs);

    // Assert
    expect(r.egp).toBe(100);
  });

  test.each([
    ['today is already in spent', { next_renewal: '2026-11-18' }],
    ['after the month end', { next_renewal: '2026-12-02' }],
    ['a stopped subscription', { status: 'Probably stopped' }],
    ['no amount', { amount: 0 }],
    ['no next date', { next_renewal: null }],
  ])('%s adds nothing', (_name, override) => {
    // Arrange
    const subs = [sub(override)];

    // Act
    const r = run(subs);

    // Assert
    expect(r.egp).toBe(0);
  });

  test('USD with a rate converts to EGP', () => {
    // Arrange
    const subs = [usd];

    // Act
    const r = run(subs);

    // Assert
    expect(r.egp).toBeCloseTo(499.5, 2);
  });

  test('USD with a rate has no pending USD', () => {
    // Arrange
    const subs = [usd];

    // Act
    const r = run(subs);

    // Assert
    expect(r.pendingUsd).toBe(0);
  });

  test('USD without a rate is left out of EGP and summed as pending', () => {
    // Arrange
    const subs = [usd];

    // Act
    const r = run(subs, [], null);

    // Assert
    expect({ egp: r.egp, pendingUsd: r.pendingUsd, items: r.items.length }).toEqual({ egp: 0, pendingUsd: 9.99, items: 0 });
  });

  test('USD with a zero rate is treated as no rate', () => {
    // Arrange
    const subs = [sub({ merchant_id: 'CLOUDCO', currency: 'USD', amount: 10 }), sub({ merchant_id: 'OTHERCO', currency: 'USD', amount: 5 })];

    // Act
    const r = run(subs, [], 0);

    // Assert
    expect({ egp: r.egp, pendingUsd: r.pendingUsd }).toEqual({ egp: 0, pendingUsd: 15 });
  });

  test('EGP and USD renewals add up apart', () => {
    // Arrange
    const subs = [sub({ merchant_id: 'CLOUDCO', currency: 'USD', amount: 10 }), sub()];

    // Act
    const r = run(subs, [], 50);

    // Assert
    expect([r.egp, r.items.length]).toEqual([600, 2]);
  });

  test('a link overrides the detected date', () => {
    // Arrange
    const subs = [sub({ next_renewal: '2026-12-20' })];

    // Act
    const r = run(subs, [link()]);

    // Assert
    expect(r.egp).toBe(100);
  });

  test('a link carries its name onto the item', () => {
    // Arrange
    const subs = [sub({ next_renewal: '2026-12-20' })];

    // Act
    const r = run(subs, [link()]);

    // Assert
    expect(r.items[0]?.linkName).toBe('Streamly Plus');
  });

  test('weekly repeats inside the window', () => {
    // Arrange
    const subs = [sub({ cycle: 'Weekly', next_renewal: '2026-11-19' })]; // 19th and 26th

    // Act
    const r = run(subs);

    // Assert
    expect(r.egp).toBe(200);
  });

  test('no subscriptions give an empty result', () => {
    // Arrange
    const subs: Subscription[] = [];

    // Act
    const r = run(subs);

    // Assert
    expect(r).toEqual({ egp: 0, pendingUsd: 0, items: [] });
  });
});

test('paceLine ends at the given forecast', () => {
  // Arrange
  const cum = [0, 10, 20];

  // Act
  const line = paceLine(cum, 4, 77);

  // Assert
  expect(line?.end).toBe(77);
});

test('paceLine without a forecast ends on the straight line', () => {
  // Arrange
  const cum = [0, 10, 20];

  // Act
  const line = paceLine(cum, 4);

  // Assert
  expect(line?.end).toBe(40);
});

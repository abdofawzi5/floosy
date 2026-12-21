import type { Category, Transaction } from '../types/domain';
import { biggest, byCategory, byMerchant, byTag, select, summary, toUsd, trend } from './reportCalc';

const cat = (id: string, type: string): Category => ({ id, type, name: id, name_ar: null, color: null, color_hex: null, disabled: false, icon: '', monthly_budget_egp: null });
const cats = new Map([['transfer_out', cat('transfer_out', 'transfer')], ['food', cat('food', 'expense')], ['fun', cat('fun', 'expense')], ['pay', cat('pay', 'income')]]);
const row = (occurred_at: string, spend_amount: number | null, o: Partial<Transaction> = {}): Transaction => ({
  occurred_at, spend_amount, category_id: 'food', tag_ids: [], merchant_id: null,
  account_id: null, amount: null, amount_egp: null, bank: null, bank_values: null, category_override: null, currency: null, description: null,
  edited: null, excluded_tag_ids: null, fx_rate: null, fx_source: null, id: null, inherited_tag_ids: null, is_spend: null, kind: null, month: null, note: null,
  rate_pending: null, reviewed: null, sms_id: null, source: null, subscription_link_id: null, subscription_link_source: null, worth_it: null, ...o,
});
const range = { from: '2026-11-01', to: '2026-11-30' };
const amounts = (rows: Transaction[]) => rows.map(r => r.spend_amount);

describe('select', () => {
  test('range edges use the Cairo day (UTC+2 in November)', () => {
    // Arrange
    const rows = [
      row('2026-10-31T22:00:00Z', 10), // 1 Nov 00:00 Cairo: in
      row('2026-10-31T21:59:00Z', 20), // 31 Oct Cairo: out
      row('2026-11-30T21:59:00Z', 30), // 30 Nov 23:59 Cairo: in
      row('2026-11-30T22:00:00Z', 40), // 1 Dec Cairo: out
    ];
    // Act
    const out = select(rows, range, cats);
    // Assert
    expect(amounts(out)).toEqual([10, 30]);
  });

  test('a tagged xfer_out counts, one with zero spend does not', () => {
    // Arrange
    const t = '2026-11-05T10:00:00Z';
    const rows = [row(t, 9, { category_id: 'transfer_out', kind: 'xfer_out' }), row(t, 0, { category_id: 'transfer_out', kind: 'xfer_out' })];
    // Act
    const out = select(rows, range, cats);
    // Assert
    expect(amounts(out)).toEqual([9]);
  });

  test('non-spending rows are dropped', () => {
    // Arrange
    const t = '2026-11-05T10:00:00Z';
    const rows = [row(t, 5, { category_id: 'pay' }), row(t, 0), row(t, null), row(t, 7)];
    // Act
    const out = select(rows, range, cats);
    // Assert
    expect(amounts(out)).toEqual([7]);
  });

  const t = '2026-11-05T10:00:00Z';
  const rows = [
    row(t, 1, { category_id: 'food', tag_ids: ['a'], merchant_id: 'm1' }),
    row(t, 2, { category_id: 'fun', tag_ids: ['b', 'c'], merchant_id: 'm2' }),
    row(t, 4, { category_id: 'fun', tag_ids: [], merchant_id: 'm1' }),
  ];

  test.each([
    ['no filters = all', {}, [1, 2, 4]],
    ['OR within categories', { cats: ['food', 'fun'] }, [1, 2, 4]],
    ['OR within tags', { tags: ['a', 'c'] }, [1, 2]],
    ['AND across tags and merchants', { tags: ['a', 'c'], merchants: ['m1'] }, [1]],
    ['AND across categories and merchants', { cats: ['fun'], merchants: ['m1'] }, [4]],
    ['an unknown tag matches nothing', { tags: ['zzz'] }, []],
  ])('%s', (_label, filter, expected) => {
    // Arrange
    const f = { ...range, ...filter };
    // Act
    const out = select(rows, f, cats);
    // Assert
    expect(amounts(out)).toEqual(expected);
  });
});

describe('summary', () => {
  const rows = [row('2026-11-05T10:00:00Z', 100), row('2026-11-06T10:00:00Z', 50), row('2026-11-06T11:00:00Z', -30)];

  test('refunds net off the total but are not counted; average per day clips to today', () => {
    // Arrange
    const opts = { ...range, today: '2026-11-10' };
    // Act
    const s = summary(rows, opts);
    // Assert
    expect([s.total, s.count, s.days, s.perDay, s.perTxn]).toEqual([120, 2, 10, 12, 60]);
  });

  test('days run to the range end once it is over', () => {
    // Arrange
    const opts = { ...range, today: '2026-12-31' };
    // Act
    const s = summary(rows, opts);
    // Assert
    expect(s.days).toBe(30);
  });

  test('no rows gives nulls', () => {
    // Arrange
    const opts = { ...range, today: '2026-11-10' };
    // Act
    const s = summary([], opts);
    // Assert
    expect([s.total, s.count, s.perDay, s.perTxn]).toEqual([0, 0, null, null]);
  });

  test('a range that has not started has no per-day figure', () => {
    // Arrange
    const opts = { ...range, today: '2026-10-31' };
    // Act
    const s = summary(rows, opts);
    // Assert
    expect(s.perDay).toBeNull();
  });
});

describe('trend', () => {
  const rows = [row('2026-11-05T10:00:00Z', 100), row('2026-12-20T10:00:00Z', 50)];

  test('61 days buckets by day with a zero-filled bucket for every day', () => {
    // Arrange
    const to = '2026-12-31';
    // Act
    const t = trend(rows, '2026-11-01', to);
    // Assert
    expect([t.unit, t.buckets.length]).toEqual(['day', 61]);
  });

  test('62 days still buckets by day', () => {
    // Arrange
    const to = '2027-01-01';
    // Act
    const t = trend(rows, '2026-11-01', to);
    // Assert
    expect(t.unit).toBe('day');
  });

  test('63 days buckets by month, zeros present', () => {
    // Arrange
    const to = '2027-01-02';
    // Act
    const t = trend(rows, '2026-11-01', to);
    // Assert
    expect(t.buckets.map(b => [b.key, b.value, b.count])).toEqual([['2026-11', 100, 1], ['2026-12', 50, 1], ['2027-01', 0, 0]]);
  });

  test('day bucket sums match the rows', () => {
    // Arrange
    const t = trend(rows, '2026-11-01', '2026-12-31');
    // Act
    const sum = t.buckets.reduce((s, b) => s + b.value, 0);
    // Assert
    expect(sum).toBe(150);
  });

  test('a row lands in its own day bucket', () => {
    // Arrange
    const t = trend(rows, '2026-11-01', '2026-12-31');
    // Act
    const fifth = t.buckets[4];
    // Assert
    expect(fifth?.value).toBe(100);
  });
});

describe('breakdowns', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const rows = ids.map((id, i) => row('2026-11-05T10:00:00Z', 100 - i, { category_id: id, tag_ids: [id], merchant_id: id }));

  test('byCategory keeps the top 5 plus an Other row', () => {
    // Arrange
    const input = rows;
    // Act
    const c = byCategory(input);
    // Assert
    expect(c).toHaveLength(6);
  });

  test('the Other row sums the rest and counts them', () => {
    // Arrange
    const c = byCategory(rows);
    // Act
    const other = c[5];
    // Assert
    expect([other?.id, other?.spent, other?.count, other?.isOther]).toEqual(['other', 95 + 94, 2, true]);
  });

  test('byTag with room for all gives no Other row', () => {
    // Arrange
    const n = 10;
    // Act
    const t = byTag(rows, n);
    // Assert
    expect(t).toHaveLength(7);
  });

  test('byMerchant has no Other row', () => {
    // Arrange
    const n = 3;
    // Act
    const m = byMerchant(rows, n);
    // Assert
    expect(m).toHaveLength(3);
  });

  test('byMerchant skips rows without a merchant', () => {
    // Arrange
    const input = [row('2026-11-05T10:00:00Z', 5)];
    // Act
    const m = byMerchant(input);
    // Assert
    expect(m).toHaveLength(0);
  });

  test('biggest drops refunds and sorts largest first', () => {
    // Arrange
    const input = [...rows, row('2026-11-05T10:00:00Z', -500)];
    // Act
    const b = biggest(input, 2);
    // Assert
    expect(amounts(b)).toEqual([100, 99]);
  });
});

describe('toUsd', () => {
  const rows = [row('2026-10-05T10:00:00Z', 500), row('2026-11-05T10:00:00Z', 1000), row('2026-11-06T10:00:00Z', 100), row('2026-09-05T10:00:00Z', 9)];
  const rates: Record<string, number> = { '2026-10': 50, '2026-11': 40 };
  const u = toUsd(rows, m => rates[m]);

  test('each row converts at its own month rate and rows without a rate are left out', () => {
    // Arrange
    const result = u;
    // Act
    const out = amounts(result.rows);
    // Assert
    expect(out).toEqual([10, 25, 2.5]);
  });

  test('months without a rate are listed with their row count', () => {
    // Arrange
    const result = u;
    // Act
    const missing = result.missing;
    // Assert
    expect(missing).toEqual([{ month: '2026-09', count: 1 }]);
  });
});

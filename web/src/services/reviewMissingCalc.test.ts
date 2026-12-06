import type { ReviewItem, Subscription, SubscriptionLink } from '../types/domain';
import type { LinkedTx } from './subLinksCalc';
import { badgeCount, missing } from './reviewMissingCalc';

const sub = (m: string, amount: number, over: Partial<Subscription> = {}): Subscription => ({
  id: `${m}-${amount}`, account_id: null, amount, charges: null, currency: 'EGP', cycle: null, first_charge: null, last_charge: '2026-11-12',
  merchant_id: m, monthly_cost: null, next_renewal: null, per_cycle: null, previous_price: null, status: 'Active', updated_at: '', ...over,
});
const tx = (linkId: number, m: string, amount: number, over: Partial<LinkedTx> = {}): LinkedTx => ({
  merchant_id: m, currency: 'EGP', amount, kind: 'charge', occurred_at: '2026-11-12T12:00:00Z',
  subscription_link_id: linkId, subscription_link_source: null, ...over,
});
const link = (id: number, m: string, amount: number, over: Partial<SubscriptionLink> = {}): SubscriptionLink => ({
  id, merchant_id: m, currency: 'EGP', amount, name: `L${id}`, app_domain: 'a.com', cycle: 'Monthly', category_id: null,
  logo_checked_at: null, logo_data: null, next_renewal: null, note: null, plan: null, updated_at: '', ...over,
});
const item: ReviewItem = { example_sms: null, last_seen: null, merchant_id: 'X', total_egp: null, tx_count: null };

type Input = Parameters<typeof missing>[0];
const caseOf = (input: Input) => missing(input).map(x => x.case);
const items = (input: Input, c: string) => missing(input).find(x => x.case === c)?.items;

describe('missing: full scenario', () => {
  const g = missing({
    review: [item],
    subs: [sub('M1', 10), sub('M2', 20), sub('M3', 30)],
    links: [link(1, 'M1', 10, { app_domain: null }), link(2, 'M2', 25), link(3, 'Z', 5, { cycle: null })],
    ratePending: [{ occurred_at: '2026-10-03' }, { occurred_at: '2026-10-20' }],
    linked: [tx(1, 'M1', 10), tx(2, 'M2', 20)],
  });

  test('groups come in order and empty groups are left out', () => {
    // Arrange
    const groups = g;
    // Act
    const order = groups.map(x => x.case);
    // Assert
    expect(order).toEqual(['A', 'B', 'D', 'E', 'F', 'G']);
  });

  test('B lists a link once', () => {
    // Arrange
    const groups = g;
    // Act
    const b = groups.find(x => x.case === 'B');
    // Assert
    expect(b?.items).toHaveLength(1);
  });

  test('G counts the rate-pending rows of the month', () => {
    // Arrange
    const groups = g;
    // Act
    const gItems = groups.find(x => x.case === 'G')?.items;
    // Assert
    expect(gItems).toEqual([{ month: '2026-10', count: 2 }]);
  });

  test('D is not in the badge', () => {
    // Arrange
    const groups = g;
    // Act
    const n = badgeCount(groups);
    // Assert
    expect(n).toBe(5);
  });
});

describe('missing: each case alone', () => {
  test('nothing missing gives an empty list', () => {
    // Arrange
    const input = { subs: [sub('M1', 10)], links: [link(1, 'M1', 10)], linked: [tx(1, 'M1', 10)] };
    // Act
    const g = missing(input);
    // Assert
    expect(g).toEqual([]);
  });

  test('empty input gives an empty list', () => {
    // Arrange
    const input = {};
    // Act
    const g = missing(input);
    // Assert
    expect(g).toEqual([]);
  });

  test('A: a review item', () => {
    // Arrange
    const input = { review: [item] };
    // Act
    const c = caseOf(input);
    // Assert
    expect(c).toEqual(['A']);
  });

  test('B: a link without a website', () => {
    // Arrange
    const input = { links: [link(1, 'M1', 10, { app_domain: null })] };
    // Act
    const c = caseOf(input);
    // Assert
    expect(c).toEqual(['B']);
  });

  test('D: a charge with no link', () => {
    // Arrange
    const input = { subs: [sub('M1', 10)] };
    // Act
    const c = caseOf(input);
    // Assert
    expect(c).toEqual(['D']);
  });

  test('E: same merchant, price differs', () => {
    // Arrange
    const input = { subs: [sub('M1', 10)], links: [link(1, 'M1', 12)], linked: [tx(1, 'M1', 10)] };
    // Act
    const c = caseOf(input);
    // Assert
    expect(c).toEqual(['E']);
  });

  test('F: a link with no cycle', () => {
    // Arrange
    const input = { links: [link(1, 'Z', 5, { cycle: null })] };
    // Act
    const c = caseOf(input);
    // Assert
    expect(c).toEqual(['F']);
  });

  test('G: rate-pending rows', () => {
    // Arrange
    const input = { ratePending: [{ occurred_at: '2026-10-03' }, { occurred_at: '2026-11-01' }] };
    // Act
    const c = caseOf(input);
    // Assert
    expect(c).toEqual(['G']);
  });

  test('G: months sorted ascending with counts', () => {
    // Arrange
    const input = { ratePending: [{ occurred_at: '2026-11-09' }, { occurred_at: '2026-10-03' }, { occurred_at: '2026-10-04' }] };
    // Act
    const g = items(input, 'G');
    // Assert
    expect(g).toEqual([{ month: '2026-10', count: 2 }, { month: '2026-11', count: 1 }]);
  });

  test('G groups by Cairo month, not UTC', () => {
    // Arrange: 2026-10-31T22:30Z is 00:30 on 1 Nov in Cairo (UTC+2)
    const input = { ratePending: [{ occurred_at: '2026-10-31T22:30:00Z' }] };
    // Act
    const g = items(input, 'G');
    // Assert
    expect(g).toEqual([{ month: '2026-11', count: 1 }]);
  });
});

describe('missing: B and F', () => {
  const both = { links: [link(1, 'Z', 5, { app_domain: null, cycle: null })] };

  test('B lists a link with no website once', () => {
    // Arrange
    const input = both;
    // Act
    const b = items(input, 'B');
    // Assert
    expect(b).toHaveLength(1);
  });

  test('F lists a link with no cycle once, a different fix than B', () => {
    // Arrange
    const input = both;
    // Act
    const f = items(input, 'F');
    // Assert
    expect(f).toHaveLength(1);
  });

  test('B never lists a link that has a website', () => {
    // Arrange
    const input = { links: [link(1, 'Z', 5, { app_domain: 'a.com', cycle: null })] };
    // Act
    const c = caseOf(input);
    // Assert
    expect(c.includes('B')).toBe(false);
  });
});

describe('missing: shared (App Store) merchant', () => {
  const input = {
    subs: [sub('APPSTORE', 5)],
    links: [link(1, 'APPSTORE', 5, { app_domain: null }), link(2, 'APPSTORE', 9, { app_domain: null }), link(3, 'APPSTORE', 3, { app_domain: 'b.com' })],
    linked: [tx(1, 'APPSTORE', 5)],
  };

  test('each link without a website is its own B item', () => {
    // Arrange
    const g = missing(input);
    // Act
    const b = g.find(x => x.case === 'B');
    // Assert
    expect(b?.case === 'B' ? b.items.map(i => i.link.id) : null).toEqual([1, 2]);
  });

  test('the charge matches link 1, so D is empty', () => {
    // Arrange
    const i = input;
    // Act
    const d = items(i, 'D');
    // Assert
    expect(d).toBeUndefined();
  });
});

describe('badgeCount', () => {
  test('skips D and counts items', () => {
    // Arrange
    const groups = [{ case: 'D', items: [1, 2] }, { case: 'A', items: [1, 2, 3] }];
    // Act
    const n = badgeCount(groups);
    // Assert
    expect(n).toBe(3);
  });

  test('empty gives 0', () => {
    // Arrange
    const groups: { case: string; items: unknown[] }[] = [];
    // Act
    const n = badgeCount(groups);
    // Assert
    expect(n).toBe(0);
  });
});

describe('missing: D skips old-price rows owned by a newer row', () => {
  const old = sub('M1', 9.99, { last_charge: '2026-10-12' });
  const cur = sub('M1', 12.99);
  const tOld = tx(1, 'M1', 9.99, { occurred_at: '2026-10-12T12:00:00Z' });
  const tCur = tx(1, 'M1', 12.99);

  test('the old-price row whose last charge is linked is not in D', () => {
    // Arrange
    const input = { subs: [old, cur], links: [link(1, 'M1', 12.99)], linked: [tOld, tCur] };
    // Act
    const d = items(input, 'D');
    // Assert
    expect(d).toBeUndefined();
  });

  test('the same row with an unlinked last charge stays in D', () => {
    // Arrange
    const input = { subs: [old, cur], links: [link(1, 'M1', 12.99)], linked: [tCur] };
    // Act
    const d = items(input, 'D');
    // Assert
    expect(d?.map(i => ('row' in i ? i.row.amount : null))).toEqual([9.99]);
  });
});

describe('missing: nothing older than 2025 is asked about', () => {
  const oldSub = (m: string) => sub(m, 10, { last_charge: '2024-12-31' });
  const g = missing({
    subs: [oldSub('M1'), sub('M2', 20)],
    links: [link(1, 'M1', 99, { app_domain: null }), link(2, 'M2', 25), link(3, 'Z', 5, { cycle: null })],
    ratePending: [{ occurred_at: '2024-12-20' }, { occurred_at: '2025-01-05' }],
    linked: [tx(1, 'M1', 10, { occurred_at: '2024-12-31T12:00:00Z' }), tx(2, 'M2', 20)],
  });

  test('pre-2025 D rows are dropped; undated orphan links and B stay', () => {
    // Arrange
    const groups = g;
    // Act
    const order = groups.map(x => x.case);
    // Assert
    expect(order).toEqual(['B', 'E', 'F', 'G']);
  });

  test('B is unchanged', () => {
    // Arrange
    const groups = g;
    // Act
    const b = groups.find(x => x.case === 'B');
    // Assert
    expect(b?.items).toHaveLength(1);
  });

  test('E keeps only the recent row', () => {
    // Arrange
    const groups = g;
    // Act
    const e = groups.find(x => x.case === 'E');
    // Assert
    expect(e?.case === 'E' ? e.items[0]?.row.merchant_id : null).toBe('M2');
  });

  test('F keeps the undated orphan link', () => {
    // Arrange
    const groups = g;
    // Act
    const f = groups.find(x => x.case === 'F');
    // Assert
    expect(f?.case === 'F' ? f.items[0]?.link?.name : null).toBe('L3');
  });

  test('G drops pre-2025 months', () => {
    // Arrange
    const groups = g;
    // Act
    const gg = groups.find(x => x.case === 'G');
    // Assert
    expect(gg?.case === 'G' ? gg.items.map(i => i.month) : null).toEqual(['2025-01']);
  });

  test('an unlinked pre-2025 row is hidden from D', () => {
    // Arrange
    const input = { subs: [oldSub('M1')] };
    // Act
    const c = caseOf(input);
    // Assert
    expect(c).toEqual([]);
  });

  test('an unlinked recent row shows in D', () => {
    // Arrange
    const input = { subs: [sub('M1', 10)] };
    // Act
    const c = caseOf(input);
    // Assert
    expect(c).toEqual(['D']);
  });
});

// Charges are noon UTC so the Cairo day equals the UTC day. All data is made up.
import type { Subscription, SubscriptionLink } from '../types/domain';
import { groupByApp, matchLinks, shownSubscriptions, subCategory, type LinkedTx } from './subLinksCalc';

const sub = (m: string, amount: number, last = '2026-11-12', currency = 'EGP'): Subscription => ({
  id: `${m}-${amount}`, account_id: null, amount, charges: null, currency, cycle: null, first_charge: null, last_charge: last,
  merchant_id: m, monthly_cost: null, next_renewal: null, per_cycle: null, previous_price: null, status: null, updated_at: '',
});
const link = (id: number, m: string, amount: number, over: Partial<SubscriptionLink> = {}): SubscriptionLink => ({
  id, merchant_id: m, currency: 'EGP', amount, name: `L${id}`, app_domain: null, category_id: null, cycle: null,
  logo_checked_at: null, logo_data: null, next_renewal: null, note: null, plan: null, updated_at: '', ...over,
});
const tx = (linkId: number | null, m: string, amount: number, day = '2026-11-12', over: Partial<LinkedTx> = {}): LinkedTx => ({
  merchant_id: m, currency: 'EGP', amount, kind: 'charge', occurred_at: `${day}T12:00:00Z`,
  subscription_link_id: linkId, subscription_link_source: null, ...over,
});
const notSub = (source: string, m: string, amount: number, day = '2026-11-12') => tx(null, m, amount, day, { subscription_link_source: source });

describe('matchLinks', () => {
  test('a row gets the link of its last charge', () => {
    // Arrange
    const subs = [sub('A', 10), sub('A', 20)];
    // Act
    const { rows } = matchLinks(subs, [link(1, 'A', 10)], [tx(1, 'A', 10)]);
    // Assert
    expect(rows[0]?.link?.id).toBe(1);
  });

  test('the amount only identifies the charge: another-amount row stays unlinked', () => {
    // Arrange
    const subs = [sub('A', 10), sub('A', 20)];
    // Act
    const { rows } = matchLinks(subs, [link(1, 'A', 10)], [tx(1, 'A', 10)]);
    // Assert
    expect(rows[1]?.link).toBeNull();
  });

  test('a linked row at the same price is not marked as differing', () => {
    // Arrange
    const subs = [sub('A', 10)];
    // Act
    const { rows } = matchLinks(subs, [link(1, 'A', 10)], [tx(1, 'A', 10)]);
    // Assert
    expect(rows[0]?.differs).toBe(false);
  });

  test('a fully matched link leaves no orphans', () => {
    // Arrange
    const subs = [sub('A', 10)];
    // Act
    const { orphans } = matchLinks(subs, [link(1, 'A', 10)], [tx(1, 'A', 10)]);
    // Assert
    expect(orphans).toHaveLength(0);
  });

  test('link price differs from the last linked charge -> differs', () => {
    // Arrange
    const subs = [sub('A', 12)];
    // Act
    const { rows } = matchLinks(subs, [link(1, 'A', 10)], [tx(1, 'A', 12)]);
    // Assert
    expect(rows[0]?.differs).toBe(true);
  });

  test('a link with no linked transaction is an orphan, beside an unlinked row', () => {
    // Arrange
    const subs = [sub('A', 12)];
    // Act
    const r = matchLinks(subs, [link(1, 'A', 10)], []);
    // Assert
    expect([r.rows.length, r.rows[0]?.link, r.orphans.length, r.orphans[0]?.orphan]).toEqual([1, null, 1, true]);
  });

  test('a link with linked charges but no detected row becomes a row with its last charge and no status', () => {
    // Arrange
    const charges = [tx(1, 'A', 10, '2026-10-01'), tx(1, 'A', 11, '2026-11-12')];
    // Act
    const r = matchLinks([], [link(1, 'A', 10)], charges);
    // Assert
    const x = r.rows[0];
    expect([r.orphans.length, x?.link?.id, x?.amount, x?.last_charge, x?.status, x?.differs, x?.orphan]).toEqual([0, 1, 11, '2026-11-12', undefined, true, undefined]);
  });

  test('two rows map to one link: the newest last charge keeps it', () => {
    // Arrange
    const subs = [sub('A', 10, '2026-10-12'), sub('A', 12, '2026-11-12')];
    const charges = [tx(1, 'A', 10, '2026-10-12'), tx(1, 'A', 12)];
    // Act
    const r = matchLinks(subs, [link(1, 'A', 12)], charges);
    // Assert
    expect([r.rows[0]?.link, r.rows[1]?.link?.id]).toEqual([null, 1]);
  });

  test('same amount, different merchants: each takes its own link', () => {
    // Arrange
    const subs = [sub('A', 10), sub('B', 10)];
    const links = [link(1, 'B', 10), link(2, 'A', 10)];
    // Act
    const r = matchLinks(subs, links, [tx(1, 'B', 10), tx(2, 'A', 10)]);
    // Assert
    expect([r.rows[0]?.link?.id, r.rows[1]?.link?.id]).toEqual([2, 1]);
  });

  test('a different currency or day does not match', () => {
    // Arrange
    const subs = [sub('A', 10, '2026-11-12', 'USD')];
    // Act
    const r = matchLinks(subs, [link(1, 'A', 10)], [tx(1, 'A', 10, '2026-11-11')]);
    // Assert
    expect(r.rows[0]?.link).toBeNull();
  });

  // Old test compared a numeric string with a number; the generated types are numbers, so compare 2 decimals instead.
  test('amounts compare to 2 decimals', () => {
    // Arrange
    const subs = [sub('A', 9.5)];
    // Act
    const r = matchLinks(subs, [link(1, 'A', 9.5)], [tx(1, 'A', 9.499)]);
    // Assert
    expect([r.rows[0]?.link?.id, r.rows[0]?.differs]).toEqual([1, false]);
  });

  test('shared: a merchant with several links marks its row and orphan shared, one with a single link not', () => {
    // Arrange
    const subs = [sub('A', 10), sub('B', 5)];
    const links = [link(1, 'A', 10), link(2, 'A', 20), link(3, 'B', 5)];
    // Act
    const r = matchLinks(subs, links, [tx(1, 'A', 10), tx(3, 'B', 5)]);
    // Assert
    expect([r.rows[0]?.shared, r.rows[1]?.shared, r.orphans[0]?.shared]).toEqual([true, false, true]);
  });

  test('no links: rows unlinked, not differing, not shared', () => {
    // Arrange
    const subs = [sub('A', 10)];
    // Act
    const r = matchLinks(subs, [], []);
    // Assert
    expect([r.rows[0]?.link, r.rows[0]?.differs, r.rows[0]?.shared]).toEqual([null, false, false]);
  });

  test('no links: no orphans', () => {
    // Arrange
    const subs = [sub('A', 10)];
    // Act
    const r = matchLinks(subs, [], []);
    // Assert
    expect(r.orphans).toHaveLength(0);
  });

  test('an orphan carries its own fields', () => {
    // Arrange
    const l = link(1, 'A', 10, { cycle: 'monthly', next_renewal: '2030-01-01' });
    // Act
    const o = matchLinks([], [l], []).orphans[0];
    // Assert
    expect([o?.id, o?.cycle, o?.next_renewal, o?.amount]).toEqual(['link-1', 'monthly', '2030-01-01', 10]);
  });

  test('a newer linked refund or declined row is not the last charge', () => {
    // Arrange
    const charges = [tx(1, 'A', 10, '2026-10-01'), tx(1, 'A', 3, '2026-11-20', { kind: 'refund' }), tx(1, 'A', 4, '2026-11-21', { kind: 'declined' })];
    // Act
    const row = matchLinks([], [link(1, 'A', 10)], charges).rows[0];
    // Assert
    expect([row?.amount, row?.last_charge, row?.differs]).toEqual([10, '2026-10-01', false]);
  });

  test('a link whose only linked row is a refund stays an orphan', () => {
    // Arrange
    const charges = [tx(1, 'A', 10, '2026-11-12', { kind: 'refund' })];
    // Act
    const r = matchLinks([], [link(1, 'A', 10)], charges);
    // Assert
    expect([r.rows.length, r.orphans.length]).toEqual([0, 1]);
  });

  test.each(['claude', 'manual'])('a last charge marked not a subscription (%s) hides the detected row', source => {
    // Arrange
    const subs = [sub('A', 10), sub('B', 10)];
    // Act
    const r = matchLinks(subs, [], [notSub(source, 'A', 10)]);
    // Assert
    expect(r.rows.map(x => x.merchant_id)).toEqual(['B']);
  });

  test('an auto null-link charge never hides the row', () => {
    // Arrange
    const subs = [sub('A', 10)];
    // Act
    const r = matchLinks(subs, [], [notSub('auto', 'A', 10)]);
    // Assert
    expect(r.rows).toHaveLength(1);
  });

  test('a linked charge on the same day and amount wins over a not-a-subscription one', () => {
    // Arrange
    const charges = [notSub('manual', 'A', 10), tx(1, 'A', 10)];
    // Act
    const r = matchLinks([sub('A', 10)], [link(1, 'A', 10)], charges);
    // Assert
    expect([r.rows.length, r.rows[0]?.link?.id]).toEqual([1, 1]);
  });

  test('a not-a-subscription charge never becomes a link last charge', () => {
    // Arrange
    const charges = [tx(1, 'A', 10, '2026-10-01'), notSub('claude', 'A', 99, '2026-11-20')];
    // Act
    const row = matchLinks([], [link(1, 'A', 10)], charges).rows[0];
    // Assert
    expect([row?.amount, row?.differs]).toEqual([10, false]);
  });
});

describe('shownSubscriptions', () => {
  test('drops a row whose merchant is marked not a subscription', () => {
    // Arrange
    const rows = [{ ...sub('A', 10), merchants: { not_subscription: true } }, { ...sub('B', 20), merchants: { not_subscription: false } }];
    // Act
    const shown = shownSubscriptions(rows);
    // Assert
    expect(shown.map(s => s.merchant_id)).toEqual(['B']);
  });

  test('keeps a row with no merchant', () => {
    // Arrange
    const rows = [{ ...sub('A', 10), merchant_id: null, merchants: null }];
    // Act
    const shown = shownSubscriptions(rows);
    // Assert
    expect(shown).toHaveLength(1);
  });

  test('strips the embedded merchant', () => {
    // Arrange
    const rows = [{ ...sub('A', 10), merchants: { not_subscription: false } }];
    // Act
    const shown = shownSubscriptions(rows);
    // Assert
    expect(shown[0]).toEqual(sub('A', 10));
  });
});

describe('subCategory', () => {
  test('the link category wins', () => {
    // Arrange
    const l = { category_id: 'x' };
    // Act
    const c = subCategory(l, { category_id: 'y' });
    // Assert
    expect(c).toBe('x');
  });

  test('falls back to the merchant category', () => {
    // Arrange
    const l = { category_id: null };
    // Act
    const c = subCategory(l, { category_id: 'y' });
    // Assert
    expect(c).toBe('y');
  });

  test('no link and no merchant gives null', () => {
    // Arrange
    const merchant = undefined;
    // Act
    const c = subCategory(null, merchant);
    // Assert
    expect(c).toBeNull();
  });
});

describe('groupByApp', () => {
  const gr = (id: number, name: string, domain: string | null, logo: string | null = null, extra: Partial<SubscriptionLink> = {}) =>
    ({ id, merchant_id: 'M', link: link(id, 'M', 1, { name, app_domain: domain, logo_data: logo, ...extra }) });
  const named = (names: [string, string][]) => groupByApp(names.map(([name, d], i) => gr(i + 1, name, d)))[0]?.name;

  test('two rows on one domain (case and spaces ignored) form one group with the first logo', () => {
    // Arrange
    const rows = [gr(1, 'Kids', ' Streamly.Example '), gr(2, 'Family', 'streamly.example', 'data:x')];
    // Act
    const g = groupByApp(rows)[0];
    // Assert
    expect([g?.rows.length, g?.logo, g?.rows.map(r => r.id)]).toEqual([2, 'data:x', [2, 1]]);
  });

  test('a lone row, a null domain and a missing link each stay single', () => {
    // Arrange
    const rows = [gr(1, 'Solo', 'solo.example'), gr(2, 'None', null), { id: 3, link: null }];
    // Act
    const out = groupByApp(rows);
    // Assert
    expect(out.filter(x => !x.domain)).toHaveLength(3);
  });

  test('group name is the most common one, ignoring case', () => {
    // Arrange
    const names: [string, string][] = [['Pro Plan', 'a.example'], ['pro plan', 'a.example'], ['X', 'a.example']];
    // Act
    const name = named(names);
    // Assert
    expect(name).toBe('Pro Plan');
  });

  test('a name tie goes to the shortest', () => {
    // Arrange
    const names: [string, string][] = [['Longer', 'a.example'], ['Short', 'a.example']];
    // Act
    const name = named(names);
    // Assert
    expect(name).toBe('Short');
  });

  test('a tie on count and length goes alphabetical', () => {
    // Arrange
    const names: [string, string][] = [['Bravo', 'a.example'], ['Alpha', 'a.example']];
    // Act
    const name = named(names);
    // Assert
    expect(name).toBe('Alpha');
  });

  test('blank names fall back to the domain', () => {
    // Arrange
    const names: [string, string][] = [[' ', 'a.example'], ['', 'a.example']];
    // Act
    const name = named(names);
    // Assert
    expect(name).toBe('a.example');
  });

  test('the merchant is never a grouping key', () => {
    // Arrange
    const rows = [gr(1, 'A', 'a.example'), gr(2, 'B', 'b.example')];
    // Act
    const out = groupByApp(rows);
    // Assert
    expect(out).toHaveLength(2);
  });

  test('two links on one domain keep one group with both rows and their prices', () => {
    // Arrange
    const s = (id: number, amount: number, account: string) => ({ id, amount, account, link: link(id, 'M', amount, { name: 'Streamflix', app_domain: 'streamflix.example' }) });
    // Act
    const out = groupByApp([s(1, 50, 'Card A'), s(2, 120, 'Card B')]);
    // Assert
    expect([out.length, out[0]?.name, out[0]?.rows.map(r => [r.amount, r.account, r.link.amount])]).toEqual([1, 'Streamflix', [[50, 'Card A', 50], [120, 'Card B', 120]]]);
  });

  test('several links on one merchant with different domains stay separate singles', () => {
    // Arrange
    const rows = [gr(1, 'Alpha', 'a.example'), gr(2, 'Beta', 'b.example'), gr(3, 'Gamma', 'c.example')];
    // Act
    const out = groupByApp(rows);
    // Assert
    expect([out.length, out.every(g => g.domain === undefined && g.rows.length === 1)]).toEqual([3, true]);
  });

  test('empty or whitespace-only domains are never grouped together', () => {
    // Arrange
    const rows = [gr(1, 'N1', ''), gr(2, 'N2', '   '), gr(3, 'N3', '')];
    // Act
    const out = groupByApp(rows);
    // Assert
    expect([out.length, out.every(g => g.domain === undefined && g.rows.length === 1)]).toEqual([3, true]);
  });

  test('logo is the first non-empty link logo', () => {
    // Arrange
    const rows = [gr(1, 'X', 'a.example', null), gr(2, 'X', 'a.example', ''), gr(3, 'X', 'a.example', 'data:y')];
    // Act
    const out = groupByApp(rows);
    // Assert
    expect(out[0]?.logo).toBe('data:y');
  });

  test('logo is null when no link has one', () => {
    // Arrange
    const rows = [gr(1, 'X', 'a.example', null), gr(2, 'X', 'a.example', '')];
    // Act
    const out = groupByApp(rows);
    // Assert
    expect(out[0]?.logo).toBeNull();
  });

  const mixed = () => [gr(1, 'Zed', null), gr(2, 'Mid', 'm.example'), gr(3, 'Abc', null), gr(4, 'Mid2', 'm.example'), gr(5, 'Mid2', 'm.example'), gr(6, 'Kilo', 'k.example')];

  test('output is sorted by display name across groups and singles', () => {
    // Arrange
    const rows = mixed();
    // Act
    const out = groupByApp(rows);
    // Assert
    expect(out.map(g => g.name ?? g.rows[0]?.link.name)).toEqual(['Abc', 'Kilo', 'Mid2', 'Zed']);
  });

  test('no row is lost', () => {
    // Arrange
    const rows = mixed();
    // Act
    const out = groupByApp(rows);
    // Assert
    expect(out.flatMap(g => g.rows.map(x => x.id)).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  test('rows inside a group sort by the nameOf callback', () => {
    // Arrange
    const rows = [{ ...gr(1, 'X', 'a.example'), merchant_id: 'M1' }, { ...gr(2, 'Y', 'a.example'), merchant_id: 'M2' }];
    const nameOf = (r: { merchant_id: string }) => (r.merchant_id === 'M1' ? 'Yak' : 'Bee');
    // Act
    const out = groupByApp(rows, nameOf);
    // Assert
    expect(out[0]?.rows.map(x => x.id)).toEqual([2, 1]);
  });
});

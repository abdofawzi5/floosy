import type { SubscriptionLink } from '../types/domain';
import { amountSuggestions, type SuggestTx } from './subAmountSuggestCalc';

const L = (id: number, name: string, amount: number | null, over: Partial<SubscriptionLink> = {}): SubscriptionLink => ({
  id, name, merchant_id: 'SHARED BILL', currency: 'EGP', amount: amount as number, app_domain: null, category_id: null, cycle: null,
  logo_checked_at: null, logo_data: null, next_renewal: null, note: null, plan: null, updated_at: '', ...over,
});
const T = (id: string, amount: number, over: Partial<SuggestTx> = {}): SuggestTx => ({
  id, merchant_id: 'SHARED BILL', occurred_at: '2026-10-05T10:00:00Z', currency: 'EGP', amount, kind: 'charge',
  subscription_link_id: null, subscription_link_source: 'auto', ...over,
});
const two = [L(1, 'App One', 42.99), L(2, 'App Two', 99)];
const unique = amountSuggestions(two, [T('t1', 42.99, { occurred_at: '2026-11-05T10:00:00Z' }), T('t2', 42.99, { occurred_at: '2026-09-05T10:00:00Z' }), T('t3', 99)]);

describe('amountSuggestions', () => {
  test('a unique match gives one suggestion per link', () => {
    // Arrange
    const result = unique;
    // Act
    const ids = result.map(r => r.link.id);
    // Assert
    expect(ids).toEqual([1, 2]);
  });

  test('a suggestion lists all tx ids, count, first and last', () => {
    // Arrange
    const first = unique[0];
    // Act
    const shape = [first?.txIds, first?.count, first?.first, first?.last];
    // Assert
    expect(shape).toEqual([['t1', 't2'], 2, '2026-09-05T10:00:00Z', '2026-11-05T10:00:00Z']);
  });

  test('two links with the same price give no suggestion', () => {
    // Arrange
    const links = [L(1, 'A', 50), L(2, 'B', 50)];
    // Act
    const r = amountSuggestions(links, [T('t1', 50)]);
    // Assert
    expect(r).toEqual([]);
  });

  test('no matching price gives none', () => {
    // Arrange
    const txs = [T('t1', 10)];
    // Act
    const r = amountSuggestions(two, txs);
    // Assert
    expect(r).toEqual([]);
  });

  test('a single-link merchant gives none (the auto rule handles it)', () => {
    // Arrange
    const links = [L(1, 'A', 42.99)];
    // Act
    const r = amountSuggestions(links, [T('t1', 42.99)]);
    // Assert
    expect(r).toEqual([]);
  });

  test('a different currency gives none', () => {
    // Arrange
    const txs = [T('t1', 42.99, { currency: 'USD' })];
    // Act
    const r = amountSuggestions(two, txs);
    // Assert
    expect(r).toEqual([]);
  });

  test.each(['manual', 'claude', null])('a row sourced %s is ignored', source => {
    // Arrange
    const txs = [T('t1', 42.99, { subscription_link_source: source })];
    // Act
    const r = amountSuggestions(two, txs);
    // Assert
    expect(r).toEqual([]);
  });

  test('an already linked row is ignored', () => {
    // Arrange
    const txs = [T('t1', 42.99, { subscription_link_id: 2 })];
    // Act
    const r = amountSuggestions(two, txs);
    // Assert
    expect(r).toEqual([]);
  });

  test.each(['charge', 'refund', 'declined'])('kind %s counts', kind => {
    // Arrange
    const txs = [T('t1', 42.99, { kind })];
    // Act
    const r = amountSuggestions(two, txs);
    // Assert
    expect(r).toHaveLength(1);
  });

  test.each(['atm', 'xfer_out', 'salary', 'card_payment', 'fee'])('kind %s does not count', kind => {
    // Arrange
    const txs = [T('t1', 42.99, { kind })];
    // Act
    const r = amountSuggestions(two, txs);
    // Assert
    expect(r).toEqual([]);
  });

  test('a link with a null amount is ignored', () => {
    // Arrange
    const links = [L(1, 'A', null), L(2, 'B', 99)];
    // Act
    const r = amountSuggestions(links, [T('t1', 42.99), T('t2', 0)]);
    // Assert
    expect(r).toEqual([]);
  });

  test('a link with a null currency is ignored', () => {
    // Arrange
    const links = [L(1, 'A', 5, { currency: null as unknown as string }), L(2, 'B', 99)];
    // Act
    const r = amountSuggestions(links, [T('t1', 5)]);
    // Assert
    expect(r).toEqual([]);
  });

  test('another merchant is not matched', () => {
    // Arrange
    const txs = [T('t1', 42.99, { merchant_id: 'OTHER' })];
    // Act
    const r = amountSuggestions(two, txs);
    // Assert
    expect(r).toEqual([]);
  });

  test('empty input gives none', () => {
    // Arrange
    const links: SubscriptionLink[] = [];
    // Act
    const r = amountSuggestions(links, []);
    // Assert
    expect(r).toEqual([]);
  });

  test('sorted by link name then id', () => {
    // Arrange
    const links = [L(9, 'Zed', 1), L(8, 'Zed', 2), L(7, 'Abc', 3)];
    // Act
    const r = amountSuggestions(links, [T('a', 1), T('b', 2), T('c', 3)]);
    // Assert
    expect(r.map(x => x.link.id)).toEqual([7, 8, 9]);
  });
});

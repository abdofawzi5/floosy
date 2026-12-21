import type { Category, Rate } from '../types/domain';
import type { ReportRow } from './reportData';
import { buildReport, filterOptions, rankChart, type ReportRefs } from './reportView';

const cat = (id: string): Category => ({ id, type: 'expense', name: id, name_ar: null, color: 1, color_hex: null, disabled: false, icon: 'tag', monthly_budget_egp: null });
const row = (id: string, spend_amount: number, o: Partial<ReportRow> = {}): ReportRow => ({
  id, occurred_at: '2026-11-05T10:00:00Z', month: '2026-11', kind: 'charge', currency: 'EGP', amount: spend_amount, amount_egp: spend_amount, spend_amount,
  category_id: 'food', merchant_id: null, account_id: null, source: 'sms', rate_pending: false, tag_ids: [], description: 'Shop', is_spend: true, ...o,
});
const refs = (rates: Rate[] = []): ReportRefs => ({ categories: ['food', 'a', 'b', 'c', 'd', 'e', 'f', 'g'].map(cat), tags: [], merchants: [], rates, accounts: [] });
const st = { from: '2026-11-01', to: '2026-11-30', cat: [], tag: [], merchant: [] };
const ctx = { today: '2026-11-30', usd: false, lang: 'en' as const };

describe('buildReport', () => {
  it('a row the view says is not spending carries the not-an-expense chip', () => {
    // Arrange
    const rows = [row('a', 50, { is_spend: false })];
    // Act
    const m = buildReport(rows, st, refs(), ctx);
    // Assert
    expect(m.biggest[0]?.chips).toEqual(['notExpense']);
  });

  it('USD with no rate leaves the row out and names the month', () => {
    // Arrange
    const rows = [row('a', 50)];
    // Act
    const m = buildReport(rows, st, refs(), { ...ctx, usd: true });
    // Assert
    expect(m.missingRates).toEqual({ months: ['2026-11'], count: 1 });
  });

  it('folds categories past the sixth into one Other row', () => {
    // Arrange
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    const rows = ids.map((id, i) => row(id, 100 - i, { category_id: id }));
    // Act
    const m = buildReport(rows, st, refs(), ctx);
    // Assert
    expect(m.cats.at(-1)).toMatchObject({ isOther: true, includes: 'f, g' });
  });

  it('one-day range lists every row of that day, newest first', () => {
    // Arrange
    const rows = [row('a', 10, { occurred_at: '2026-11-05T08:00:00Z' }), row('b', 20, { occurred_at: '2026-11-05T12:00:00Z' }), row('c', 30, { occurred_at: '2026-11-06T12:00:00Z' })];
    // Act
    const m = buildReport(rows, { ...st, from: '2026-11-05', to: '2026-11-05' }, refs(), ctx, rows);
    // Assert
    expect(m.day?.map((x) => x.id)).toEqual(['b', 'a']);
  });

  it('one-day list given the day rows includes a non-spend row', () => {
    // Arrange
    const dayRaw = [row('a', 10), row('z', 0, { kind: 'salary', is_spend: false, category_id: null })];
    // Act
    const m = buildReport([row('a', 10)], { ...st, from: '2026-11-05', to: '2026-11-05' }, refs(), ctx, dayRaw);
    // Assert
    expect(m.day?.map((x) => x.id).sort()).toEqual(['a', 'z']);
  });

  it('one-day list leaves out rows of another day', () => {
    // Arrange
    const dayRaw = [row('a', 10), row('x', 0, { occurred_at: '2026-11-06T10:00:00Z', is_spend: false })];
    // Act
    const m = buildReport([row('a', 10)], { ...st, from: '2026-11-05', to: '2026-11-05' }, refs(), ctx, dayRaw);
    // Assert
    expect(m.day?.map((x) => x.id)).toEqual(['a']);
  });

  it('a non-spend row in the day list does not change the KPIs', () => {
    // Arrange
    const dayRaw = [row('a', 10), row('z', 0, { kind: 'declined', is_spend: false })];
    // Act
    const m = buildReport([row('a', 10)], { ...st, from: '2026-11-05', to: '2026-11-05' }, refs(), ctx, dayRaw);
    // Assert
    expect(m.kpi.count).toBe(1);
  });

  it('USD keeps a zero-amount day row when the month has no rate', () => {
    // Arrange
    const dayRaw = [row('a', 10), row('z', 0, { kind: 'declined', is_spend: false })];
    // Act
    const m = buildReport([row('a', 10)], { ...st, from: '2026-11-05', to: '2026-11-05' }, refs(), { ...ctx, usd: true }, dayRaw);
    // Assert
    expect(m.day?.map((x) => x.id)).toEqual(['z']);
  });

  const dayOf = (extra: ReportRow[], c = ctx, rates: Rate[] = []) =>
    buildReport([row('a', 10)], { ...st, from: '2026-11-05', to: '2026-11-05' }, refs(rates), c, [row('a', 10), ...extra]);

  it('day list shows a salary row at its real amount', () => {
    // Arrange / Act
    const m = dayOf([row('s', 0, { kind: 'salary', is_spend: false, amount: 900, amount_egp: 900 })]);
    // Assert
    expect(m.day?.find((x) => x.id === 's')?.amount).toBe(900);
  });

  it('day list shows a transfer out as a negative amount', () => {
    // Arrange / Act
    const m = dayOf([row('x', 0, { kind: 'xfer_out', is_spend: false, amount: 300, amount_egp: 300 })]);
    // Assert
    expect(m.day?.find((x) => x.id === 'x')?.amount).toBe(-300);
  });

  it('USD converts a non-spend day row with the month rate', () => {
    // Arrange / Act
    const m = dayOf([row('s', 0, { kind: 'salary', is_spend: false, amount: 900, amount_egp: 900 })], { ...ctx, usd: true }, [{ month: '2026-11', egp_per_usd: 50 } as Rate]);
    // Assert
    expect(m.day?.find((x) => x.id === 's')?.amount).toBe(18);
  });

  it('USD with no rate keeps a non-spend day row with no amount', () => {
    // Arrange / Act
    const m = dayOf([row('s', 0, { kind: 'salary', is_spend: false, amount: 900, amount_egp: 900 })], { ...ctx, usd: true });
    // Assert
    expect(m.day?.find((x) => x.id === 's')?.amount).toBeNull();
  });

  it('a category filter applies to the day rows', () => {
    // Arrange
    const dayRaw = [row('a', 10), row('b', 0, { category_id: 'a', is_spend: false })];
    // Act
    const m = buildReport([row('a', 10)], { ...st, from: '2026-11-05', to: '2026-11-05', cat: ['a'] }, refs(), ctx, dayRaw);
    // Assert
    expect(m.day?.map((x) => x.id)).toEqual(['b']);
  });

  it('a tag filter applies to the day rows', () => {
    // Arrange
    const dayRaw = [row('a', 10, { tag_ids: ['t'] }), row('b', 0, { is_spend: false })];
    // Act
    const m = buildReport([row('a', 10, { tag_ids: ['t'] })], { ...st, from: '2026-11-05', to: '2026-11-05', tag: ['t'] }, refs(), ctx, dayRaw);
    // Assert
    expect(m.day?.map((x) => x.id)).toEqual(['a']);
  });

  it('longer range has no day list', () => {
    // Arrange / Act
    const m = buildReport([row('a', 10)], st, refs(), ctx);
    // Assert
    expect(m.day).toBeNull();
  });

  it('rank chart gives share ticks, short names and an unselectable Other', () => {
    // Arrange
    const m = buildReport([row('a', 75, { category_id: 'a' }), row('b', 25, { category_id: 'b' })], st, refs(), ctx);
    // Act
    const c = rankChart(m.cats, 'Other');
    // Assert
    expect(c.points.map((p) => [p.tick, p.selectable])).toEqual([['75%', true], ['25%', true]]);
  });
});

describe('filterOptions', () => {
  it('keeps Transfers out pickable, so its rank bar can filter the report', () => {
    // Arrange
    const categories = [cat('food'), { ...cat('transfer_out'), type: 'transfer' }];
    // Act
    const o = filterOptions({ ...refs(), categories }, 'en');
    // Assert
    expect(o.cat.map((x) => x.value)).toEqual(['food', 'transfer_out']);
  });
});

import type { Category, Rate } from '../types/domain';
import type { ReportRow } from './reportData';
import { buildReport, type ReportRefs } from './reportView';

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
});

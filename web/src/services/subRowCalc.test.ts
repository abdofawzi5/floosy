import { describe, expect, it } from 'vitest';
import type { SubRow } from './subLinksCalc';
import { groupHeader, payModel, rowModel, type RowContext } from './subRowCalc';

const ctx: RowContext = { merchants: [{ id: 'm-1', display_name: 'Acme Video', category_id: 'c-1' }], meta: new Map(), usdRate: 50, today: '2026-01-10' };
const base: SubRow = { id: 's-1', merchant_id: 'm-1', currency: 'EGP', amount: 100, cycle: 'Monthly', next_renewal: '2026-01-12', link: null, differs: false, shared: false, status: 'Active', last_charge: '2026-01-01' };

const aLink = { id: 1, amount: 100, app_domain: null, category_id: null, currency: 'EGP', cycle: null, logo_checked_at: null, logo_data: null, merchant_id: 'm-1', name: 'Acme', next_renewal: null, note: null, plan: null, updated_at: '2026-01-01T00:00:00Z' };

describe('rowModel', () => {
  it('shows the failing chip even when the price rose', () => {
    // Arrange
    const row = { ...base, status: 'Failing (declined)', previous_price: 50 };
    // Act
    const m = rowModel(row, ctx);
    // Assert
    expect(m.chip).toEqual({ kind: 'failing' });
  });

  it('shows the price-up chip with its percent', () => {
    // Arrange
    const row = { ...base, previous_price: 80, link: aLink };
    // Act
    const m = rowModel(row, ctx);
    // Assert
    expect(m.chip).toEqual({ kind: 'priceUp', from: 80, to: 100, currency: 'EGP', pct: 25 });
  });

  it('marks an unlinked, unremarkable row as not linked', () => {
    // Arrange / Act
    const m = rowModel(base, ctx);
    // Assert
    expect(m.chip).toEqual({ kind: 'unlinked' });
  });

  it('shows the last payment, not a renewal, for a stopped plan', () => {
    // Arrange
    const row = { ...base, status: 'Probably stopped' };
    // Act
    const m = rowModel(row, ctx);
    // Assert
    expect(m.renew).toEqual({ kind: 'paid', date: '2026-01-01' });
  });
});

describe('payModel', () => {
  it('converts the USD total at the saved rate', () => {
    // Arrange
    const usd = { ...base, currency: 'USD', amount: 10 };
    // Act
    const p = payModel([usd], ctx.merchants, 50);
    // Assert
    expect(p.usdAbout).toEqual({ month: 500, year: 6000 });
  });
});

describe('groupHeader', () => {
  it('counts stopped links and keeps the whole group in the total', () => {
    // Arrange
    const group = { domain: 'acme.example', rows: [base, { ...base, id: 's-2', status: 'Probably stopped' }] };
    // Act
    const h = groupHeader(group, 1);
    // Assert
    expect(h).toMatchObject({ total: 2, shown: 1, stopped: 1 });
  });
});

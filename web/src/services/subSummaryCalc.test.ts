import type { SubscriptionLink } from '../types/domain';
import type { SubRow } from './subLinksCalc';
import { FAILING, STOPPED, aboutEgp, costs, needsLook, noCycle, plan, renewing, yearlyBilled } from './subSummaryCalc';

const s = (id: number, amount: number, cycle: string | null, extra: Partial<SubRow> = {}): SubRow => ({
  id: String(id), account_id: null, amount, charges: null, currency: 'EGP', cycle, first_charge: null, last_charge: null, merchant_id: 'M',
  monthly_cost: null, next_renewal: null, per_cycle: null, previous_price: null, status: null, updated_at: '',
  link: null, differs: false, shared: false, ...extra,
});
const lnk = (over: Partial<SubscriptionLink>): SubscriptionLink => ({
  id: 1, merchant_id: 'M', currency: 'EGP', amount: 0, name: 'L', app_domain: null, category_id: null, cycle: null,
  logo_checked_at: null, logo_data: null, next_renewal: null, note: null, plan: null, updated_at: '', ...over,
});
const orphan = (over: Partial<SubscriptionLink>): SubRow => {
  const link = lnk(over);
  return s(0, link.amount, link.cycle, { orphan: true, currency: link.currency, link });
};

describe('costs', () => {
  const mixed = costs([s(1, 100, 'Monthly'), s(2, 1200, 'Yearly'), s(3, 12, 'Weekly'), s(4, 300, 'Quarterly'), s(5, 600, 'Half-yearly')]);

  test('monthly total uses each cycle factor', () => {
    // Arrange
    const expected = 100 + 100 + 52 + 100 + 100;
    // Act
    const month = mixed.EGP?.month ?? NaN;
    // Assert
    expect(month).toBeCloseTo(expected, 9);
  });

  test('yearly total uses each cycle factor', () => {
    // Arrange
    const expected = 1200 + 1200 + 624 + 1200 + 1200;
    // Act
    const year = mixed.EGP?.year ?? NaN;
    // Assert
    expect(year).toBeCloseTo(expected, 9);
  });

  test('currencies stay apart', () => {
    // Arrange
    const rows = [s(1, 10, 'Yearly', { currency: 'USD' }), s(2, 5, 'Monthly')];
    // Act
    const c = costs(rows);
    // Assert
    expect(Object.keys(c).sort()).toEqual(['EGP', 'USD']);
  });

  test('yearly is not a rounded monthly x 12', () => {
    // Arrange
    const rows = [s(1, 10, 'Yearly', { currency: 'USD' })];
    // Act
    const c = costs(rows);
    // Assert
    expect(c.USD?.year).toBe(10);
  });

  test('monthly of a yearly price is the price over 12', () => {
    // Arrange
    const rows = [s(1, 10, 'Yearly', { currency: 'USD' })];
    // Act
    const c = costs(rows);
    // Assert
    expect((c.USD?.month ?? NaN) * 12).toBeCloseTo(10, 9);
  });

  test('stopped rows are left out and failing still counts', () => {
    // Arrange
    const rows = [s(1, 100, 'Monthly', { status: STOPPED }), s(2, 50, 'Monthly', { status: FAILING })];
    // Act
    const c = costs(rows);
    // Assert
    expect(c.EGP?.month).toBe(50);
  });

  test('the link wins over the detected row', () => {
    // Arrange
    const r = s(1, 100, 'Monthly', { link: lnk({ amount: 120, cycle: null }) });
    // Act
    const c = costs([r]);
    // Assert
    expect(c.EGP?.month).toBe(120);
  });

  test('an orphan link counts from its own fields', () => {
    // Arrange
    const o = orphan({ amount: 40, cycle: 'Yearly' });
    // Act
    const c = costs([o]);
    // Assert
    expect(c.EGP?.year).toBe(40);
  });

  test('a detected row costs per_cycle charges', () => {
    // Arrange
    const r = s(1, 100, 'Monthly', { per_cycle: 2 });
    // Act
    const c = costs([r]);
    // Assert
    expect(c.EGP?.month).toBe(200);
  });

  test('a link price is per plan, not times per_cycle', () => {
    // Arrange
    const r = s(1, 100, 'Monthly', { per_cycle: 2, link: lnk({ amount: 120 }) });
    // Act
    const c = costs([r]);
    // Assert
    expect(c.EGP?.month).toBe(120);
  });

  test('an orphan with no cycle is left out of totals', () => {
    // Arrange
    const rows = [orphan({ amount: 40, cycle: null }), s(1, 5, 'Monthly')];
    // Act
    const c = costs(rows);
    // Assert
    expect(c).toEqual({ EGP: { month: 5, year: 60 } });
  });
});

describe('noCycle and yearlyBilled', () => {
  test('an orphan with no cycle is listed', () => {
    // Arrange
    const o = orphan({ amount: 40, cycle: null });
    // Act
    const list = noCycle([o, s(1, 5, 'Monthly')]);
    // Assert
    expect(list).toEqual([o]);
  });

  test('an orphan link with a yearly cycle is yearly billed', () => {
    // Arrange
    const o = orphan({ amount: 40, cycle: 'Yearly' });
    // Act
    const list = yearlyBilled([o]);
    // Assert
    expect(list).toHaveLength(1);
  });
});

describe('plan', () => {
  test('the link wins; an empty link cycle and date fall back to the row', () => {
    // Arrange
    const r = s(1, 100, 'Monthly', { next_renewal: '2026-12-05', link: lnk({ amount: 120, cycle: null, next_renewal: null }) });
    // Act
    const p = plan(r);
    // Assert
    expect(p).toEqual({ amount: 120, currency: 'EGP', cycle: 'Monthly', next: '2026-12-05' });
  });
});

describe('renewing', () => {
  test('keeps 0..7 days ahead, earliest first, and drops stopped, failing and past rows', () => {
    // Arrange
    const t = '2026-12-01';
    const rows = [
      s(1, 1, 'Monthly', { next_renewal: '2026-12-08' }), s(2, 1, 'Monthly', { next_renewal: '2026-12-02' }), s(3, 1, 'Monthly', { next_renewal: '2026-12-09' }),
      s(4, 1, 'Monthly', { next_renewal: '2026-12-03', status: FAILING }), s(5, 1, 'Monthly', { next_renewal: '2026-12-03', status: STOPPED }),
      s(6, 1, 'Monthly', { next_renewal: '2026-11-30' }),
    ];
    // Act
    const ids = renewing(rows, t).map(r => r.id);
    // Assert
    expect(ids).toEqual(['2', '1']);
  });
});

describe('needsLook', () => {
  const linked = { link: lnk({ amount: 10 }) };

  test('a price rise needs a look', () => {
    // Arrange
    const r = s(1, 12, 'Monthly', { previous_price: 10 });
    // Act
    const v = needsLook(r);
    // Assert
    expect(v).toBe(true);
  });

  test('a stopped row needs a look', () => {
    // Arrange
    const r = s(1, 10, 'Monthly', { status: STOPPED });
    // Act
    const v = needsLook(r);
    // Assert
    expect(v).toBe(true);
  });

  test('a linked row at the same price does not', () => {
    // Arrange
    const r = s(1, 10, 'Monthly', { previous_price: 10, ...linked });
    // Act
    const v = needsLook(r);
    // Assert
    expect(v).toBe(false);
  });

  test('a differing linked row needs a look', () => {
    // Arrange
    const r = s(1, 10, 'Monthly', { ...linked, differs: true });
    // Act
    const v = needsLook(r);
    // Assert
    expect(v).toBe(true);
  });

  test('a failing linked row needs a look', () => {
    // Arrange
    const r = s(1, 10, 'Monthly', { status: FAILING, ...linked });
    // Act
    const v = needsLook(r);
    // Assert
    expect(v).toBe(true);
  });

  test('an unlinked row needs a look', () => {
    // Arrange
    const r = s(1, 10, 'Monthly');
    // Act
    const v = needsLook(r);
    // Assert
    expect(v).toBe(true);
  });

  test('a plain linked row does not', () => {
    // Arrange
    const r = s(1, 10, 'Monthly', linked);
    // Act
    const v = needsLook(r);
    // Assert
    expect(v).toBe(false);
  });

  test('an orphan link does not', () => {
    // Arrange
    const o = orphan({ amount: 10, cycle: 'Monthly' });
    // Act
    const v = needsLook(o);
    // Assert
    expect(v).toBe(false);
  });

  test('an unlinked row whose last charge is owned by a newer row does not', () => {
    // Arrange
    const r = s(1, 5, 'Monthly', { linkedTo: lnk({ id: 1 }) });
    // Act
    const v = needsLook(r);
    // Assert
    expect(v).toBe(false);
  });
});

describe('aboutEgp', () => {
  test('multiplies by the rate', () => {
    // Arrange
    const rate = 50;
    // Act
    const v = aboutEgp(2, rate);
    // Assert
    expect(v).toBe(100);
  });

  test('no rate gives null', () => {
    // Arrange
    const rate = 0;
    // Act
    const v = aboutEgp(2, rate);
    // Assert
    expect(v).toBeNull();
  });
});

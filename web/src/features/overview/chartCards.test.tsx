import { fireEvent, screen, within } from '@testing-library/react';
import { renderThemed } from '../../components/a.test-utils';
import { CategoryChartCard } from './CategoryChartCard';
import { HeroCard } from './HeroCard';
import { KpiRow } from './KpiRow';
import { MoreDetailCard } from './MoreDetailCard';
import { NeedsCard } from './NeedsCard';
import { TrendChartCard } from './TrendChartCard';
import { useCategoryCard, usePaceCard, useSixMonthCard, useTagCard } from './chartHooks';
import { useDetailCard, useHeroCard, useNeedsCard } from './heroHooks';
import { useKpiCards } from './hooks';

vi.mock('./chartHooks');
vi.mock('./heroHooks');
vi.mock('./hooks');
vi.mock('../settings/useSettingsMutations', () => ({ useDefaultCurrency: () => ({ mutate: vi.fn(), isPending: false }) }));

// jsdom has no ResizeObserver and no layout; the chart only needs the observer to exist.
beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
});
afterAll(() => vi.unstubAllGlobals());

const ok = { pending: false, failed: false, retry: vi.fn() };
const loading = { pending: true, failed: false, retry: vi.fn() };
const failed = { pending: false, failed: true, retry: vi.fn() };
// Hook return values are partial fixtures; the cards only read what each test sets.
const set = (hook: unknown, value: object) => vi.mocked(hook as () => unknown).mockReturnValue(value);

const pace = { hidden: false, currency: 'EGP' };
const days = [{ day: 1, run: 100, that: 100, future: false }, { day: 2, run: 150, that: 50, future: false }];
const paceView = { dim: 28, day: 2, total: 150, end: null, empty: false, days };
const sixView = { empty: false, estimated: false, noRate: [], values: [{ month: '2026-01', v: 900, est: false }, { month: '2026-02', v: 1000, est: false }] };
const category = { id: 'c1', label: 'Groceries', spent: 400, budget: null, state: 'none', diff: 0, icon: null, color: undefined, disabled: false };
const catBase = { hidden: false, currency: 'EGP', items: [category], share: { slices: [{ id: 'c1', label: 'Groceries', p: 100, v: 400, includes: '' }], total: 400, chart: false } };

describe('hero card', () => {
  const view = { isCurrent: false, day: 28, dim: 28, spent: 1000, net: 500, meter: null, change: null, forecast: null };

  test('data shows the closed-month headline', () => {
    // Arrange
    set(useHeroCard, { ...ok, hidden: false, currency: 'EGP', view });
    // Act
    renderThemed(<HeroCard month="2026-02" />);
    // Assert
    expect(screen.getByRole('region', { name: 'Spent in February 2026' })).toBeInTheDocument();
  });

  test('hidden (month without spending) renders nothing', () => {
    // Arrange
    set(useHeroCard, { ...ok, hidden: true, currency: 'EGP', view: null });
    // Act
    const { container } = renderThemed(<HeroCard month="2026-02" />);
    // Assert
    expect(container).toBeEmptyDOMElement();
  });

  test('loading shows a loading skeleton', () => {
    // Arrange
    set(useHeroCard, { ...loading, hidden: false, currency: 'EGP', view: null });
    // Act
    renderThemed(<HeroCard month="2026-02" />);
    // Assert
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  test('error renders nothing (the KPI row shows the error)', () => {
    // Arrange
    set(useHeroCard, { ...failed, hidden: false, currency: 'EGP', view: null });
    // Act
    const { container } = renderThemed(<HeroCard month="2026-02" />);
    // Assert
    expect(container).toBeEmptyDOMElement();
  });
});

describe('KPI row', () => {
  const cur = { usd: false, currency: 'EGP', rate: null, notice: 'none' };
  const view = { currency: 'EGP', isCurrent: false, month: '2026-02', salary: 5000, perDay: 100, days: 28, txCount: 12, fixed: 300, subs: 200, inst: 100, fixedChange: null };
  const base = { ...ok, cur, empty: false, view };

  test('data shows the four KPI labels', () => {
    // Arrange
    set(useKpiCards, base);
    // Act
    renderThemed(<KpiRow month="2026-02" />);
    // Assert
    expect(screen.getByText('Average per day')).toBeInTheDocument();
  });

  test('empty month shows the no-spending state', () => {
    // Arrange
    set(useKpiCards, { ...base, empty: true, view: null });
    // Act
    renderThemed(<KpiRow month="2026-02" />);
    // Assert
    expect(screen.getByRole('heading', { name: 'No spending in February 2026' })).toBeInTheDocument();
  });

  test('loading shows a loading skeleton', () => {
    // Arrange
    set(useKpiCards, { ...base, ...loading, view: null });
    // Act
    renderThemed(<KpiRow month="2026-02" />);
    // Assert
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  test('error shows the error title', () => {
    // Arrange
    set(useKpiCards, { ...base, ...failed, view: null });
    // Act
    renderThemed(<KpiRow month="2026-02" />);
    // Assert
    expect(screen.getByText('Could not load Overview')).toBeInTheDocument();
  });

  test('USD mode with no rate shows the missing-rate notice', () => {
    // Arrange
    set(useKpiCards, { ...base, cur: { usd: true, currency: 'USD', rate: null, notice: 'missing', rateMonth: null } });
    // Act
    renderThemed(<KpiRow month="2026-02" />);
    // Assert
    expect(screen.getByText('No rate for February 2026')).toBeInTheDocument();
  });
});

describe('needs card', () => {
  test('data shows a review row', () => {
    // Arrange
    set(useNeedsCard, { rows: [{ kind: 'review', count: 2 }], currency: 'EGP' });
    // Act
    renderThemed(<NeedsCard month="2026-02" />);
    // Assert
    expect(screen.getByText('2 merchants need a category')).toBeInTheDocument();
  });

  test('empty (nothing to look at) renders nothing', () => {
    // Arrange
    set(useNeedsCard, { rows: [], currency: 'EGP' });
    // Act
    const { container } = renderThemed(<NeedsCard month="2026-02" />);
    // Assert
    expect(container).toBeEmptyDOMElement();
  });
});

describe('more detail card', () => {
  const view = { allUsd: true, foreignCount: 0, card: 800, foreign: 0, cash: 100, refunds: 0, spent: 900, withdrawn: 200, xIn: 0, xOut: 0, repaid: 0 };

  test('data shows both disclosures', () => {
    // Arrange
    set(useDetailCard, { view, currency: 'EGP' });
    // Act
    renderThemed(<MoreDetailCard month="2026-02" />);
    // Assert
    expect(screen.getByRole('button', { name: 'Money moving, not spent' })).toBeInTheDocument();
  });

  test('empty or still loading renders nothing', () => {
    // Arrange
    set(useDetailCard, { view: null, currency: 'EGP' });
    // Act
    const { container } = renderThemed(<MoreDetailCard month="2026-02" />);
    // Assert
    expect(container).toBeEmptyDOMElement();
  });
});

describe('trend charts card', () => {
  const six = { ...ok, currency: 'EGP', view: sixView };

  test('pace data shows the pace subtitle', () => {
    // Arrange
    set(usePaceCard, { ...ok, ...pace, view: paceView });
    set(useSixMonthCard, six);
    // Act
    renderThemed(<TrendChartCard month="2026-02" />);
    // Assert
    expect(screen.getByText(/^Month closed · /)).toBeInTheDocument();
  });

  test('pace empty says there is no spending yet', () => {
    // Arrange
    set(usePaceCard, { ...ok, ...pace, view: { ...paceView, empty: true } });
    set(useSixMonthCard, six);
    // Act
    renderThemed(<TrendChartCard month="2026-02" />);
    // Assert
    expect(screen.getByText('No spending yet in February 2026')).toBeInTheDocument();
  });

  test('pace loading shows a loading skeleton', () => {
    // Arrange
    set(usePaceCard, { ...loading, ...pace, view: null });
    set(useSixMonthCard, six);
    // Act
    renderThemed(<TrendChartCard month="2026-02" />);
    // Assert
    expect(screen.getByRole('region', { name: 'This month so far' }).querySelector('[role="status"]')).not.toBeNull();
  });

  test('pace error keeps the six-month card and shows one retry', () => {
    // Arrange
    set(usePaceCard, { ...failed, ...pace, view: null });
    set(useSixMonthCard, six);
    // Act
    renderThemed(<TrendChartCard month="2026-02" />);
    // Assert
    expect(screen.getAllByRole('button', { name: 'Try again' })).toHaveLength(1);
  });

  test('pace hidden (USD with no rate) renders no pace card', () => {
    // Arrange
    set(usePaceCard, { ...ok, hidden: true, currency: 'USD', view: null });
    set(useSixMonthCard, six);
    // Act
    renderThemed(<TrendChartCard month="2026-02" />);
    // Assert
    expect(screen.queryByRole('region', { name: 'This month so far' })).toBeNull();
  });

  test('six-month data shows its subtitle', () => {
    // Arrange
    set(usePaceCard, { ...ok, ...pace, view: paceView });
    set(useSixMonthCard, six);
    // Act
    renderThemed(<TrendChartCard month="2026-02" />);
    // Assert
    expect(screen.getByText('Total spending per month, in EGP')).toBeInTheDocument();
  });

  test('six-month empty says there was no spending', () => {
    // Arrange
    set(usePaceCard, { ...ok, ...pace, view: paceView });
    set(useSixMonthCard, { ...ok, currency: 'EGP', view: { ...sixView, empty: true } });
    // Act
    renderThemed(<TrendChartCard month="2026-02" />);
    // Assert
    expect(screen.getByText('No spending in the last 6 months')).toBeInTheDocument();
  });

  test('six-month loading shows a loading skeleton', () => {
    // Arrange
    set(usePaceCard, { ...ok, ...pace, view: paceView });
    set(useSixMonthCard, { ...loading, currency: 'EGP', view: null });
    // Act
    renderThemed(<TrendChartCard month="2026-02" />);
    // Assert
    expect(screen.getByRole('region', { name: 'Last 6 months' }).querySelector('[role="status"]')).not.toBeNull();
  });

  test('six-month error shows a retry button', () => {
    // Arrange
    set(usePaceCard, { ...ok, ...pace, view: paceView });
    set(useSixMonthCard, { ...failed, currency: 'EGP', view: null });
    // Act
    renderThemed(<TrendChartCard month="2026-02" />);
    // Assert
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

describe('overview drill-downs', () => {
  const six = { ...ok, currency: 'EGP', view: sixView };

  test('a pace bar opens the Report for that day', () => {
    // Arrange
    set(usePaceCard, { ...ok, ...pace, view: paceView });
    set(useSixMonthCard, six);
    renderThemed(<TrendChartCard month="2026-02" />);
    const chart = screen.getByRole('listbox', { name: /^Spending by day/ });
    fireEvent.focus(chart);
    // Act
    fireEvent.keyDown(chart, { key: 'Enter' });
    // Assert
    expect(location.hash).toBe('#report?from=2026-02-01&to=2026-02-01');
  });

  test('a six-month table row opens Transactions for that month', () => {
    // Arrange
    set(usePaceCard, { ...ok, ...pace, view: paceView });
    set(useSixMonthCard, six);
    renderThemed(<TrendChartCard month="2026-02" />);
    const card = within(screen.getByRole('region', { name: 'Last 6 months' }));
    fireEvent.click(card.getByRole('button', { name: 'View as table' }));
    // Act
    fireEvent.click(card.getByRole('button', { name: 'See January 2026 transactions' }));
    // Assert
    expect(location.hash).toBe('#transactions?month=2026-01');
  });

  test('Load more shows more category rows', () => {
    // Arrange
    const items = Array.from({ length: 7 }, (_, i) => ({ ...category, id: `c${i}`, label: `Cat ${i}` }));
    set(useCategoryCard, { ...ok, ...catBase, items });
    set(useTagCard, { hidden: false, currency: 'EGP', pending: false, items: [] });
    renderThemed(<CategoryChartCard month="2026-02" />);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Load more (2 left)' }));
    // Assert
    expect(screen.queryByRole('button', { name: /Load more/ })).toBeNull();
  });
});

describe('category charts card', () => {
  const tags = { hidden: false, currency: 'EGP', pending: false, items: [] };

  test('where-it-went data shows the category row', () => {
    // Arrange
    set(useCategoryCard, { ...ok, ...catBase });
    set(useTagCard, tags);
    // Act
    renderThemed(<CategoryChartCard month="2026-02" />);
    // Assert
    expect(screen.getAllByText('Groceries').length).toBeGreaterThan(0);
  });

  test('where-it-went empty says there is no spending by category', () => {
    // Arrange
    set(useCategoryCard, { ...ok, ...catBase, items: [], share: { slices: [], total: 0, chart: false } });
    set(useTagCard, tags);
    // Act
    renderThemed(<CategoryChartCard month="2026-02" />);
    // Assert
    expect(screen.getAllByText('No spending by category yet')).toHaveLength(2);
  });

  test('where-it-went loading shows a loading skeleton', () => {
    // Arrange
    set(useCategoryCard, { ...loading, ...catBase, items: null, share: null });
    set(useTagCard, tags);
    // Act
    renderThemed(<CategoryChartCard month="2026-02" />);
    // Assert
    expect(screen.getByRole('region', { name: 'Where it went' }).querySelector('[role="status"]')).not.toBeNull();
  });

  test('where-it-went error shows a retry button for each failing card', () => {
    // Arrange
    set(useCategoryCard, { ...failed, ...catBase, items: null, share: null });
    set(useTagCard, tags);
    // Act
    renderThemed(<CategoryChartCard month="2026-02" />);
    // Assert
    expect(screen.getAllByRole('button', { name: 'Try again' })).toHaveLength(2);
  });

  test('where-it-went hidden renders no category card', () => {
    // Arrange
    set(useCategoryCard, { ...ok, ...catBase, hidden: true });
    set(useTagCard, tags);
    // Act
    renderThemed(<CategoryChartCard month="2026-02" />);
    // Assert
    expect(screen.queryByRole('region', { name: 'Where it went' })).toBeNull();
  });

  test('tags data shows the tag row', () => {
    // Arrange
    set(useCategoryCard, { ...ok, ...catBase });
    set(useTagCard, { ...tags, items: [{ id: 't1', label: 'Holiday', spent: 80, count: 1, color: undefined, disabled: false }] });
    // Act
    renderThemed(<CategoryChartCard month="2026-02" />);
    // Assert
    expect(screen.getByText('Holiday')).toBeInTheDocument();
  });

  test('tags loading shows a loading skeleton', () => {
    // Arrange
    set(useCategoryCard, { ...ok, ...catBase });
    set(useTagCard, { ...tags, pending: true, items: null });
    // Act
    renderThemed(<CategoryChartCard month="2026-02" />);
    // Assert
    expect(screen.getByRole('region', { name: 'Spending by tag' }).querySelector('[role="status"]')).not.toBeNull();
  });

  test('tags hidden (failed to load) renders no tag card', () => {
    // Arrange
    set(useCategoryCard, { ...ok, ...catBase });
    set(useTagCard, { ...tags, hidden: true, items: null });
    // Act
    renderThemed(<CategoryChartCard month="2026-02" />);
    // Assert
    expect(screen.queryByRole('region', { name: 'Spending by tag' })).toBeNull();
  });

  test('share data shows the share card', () => {
    // Arrange
    set(useCategoryCard, { ...ok, ...catBase });
    set(useTagCard, tags);
    // Act
    renderThemed(<CategoryChartCard month="2026-02" />);
    // Assert
    expect(screen.getByRole('region', { name: 'Share by category' })).toBeInTheDocument();
  });
});

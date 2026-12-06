import { screen } from '@testing-library/react';
import { renderThemed } from '../../components/a.test-utils';
import { feeMonths } from '../../services/feesCalc';
import { CashCheckCard } from './CashCheckCard';
import { CheckinPromptCard } from './CheckinPromptCard';
import { FeesCard } from './FeesCard';
import { HeatmapCard } from './HeatmapCard';
import { LeftTodayCard } from './LeftTodayCard';
import { LetterCard } from './LetterCard';
import { RegretCard } from './RegretCard';
import { UsdCard } from './UsdCard';
import { useCashCheckCard, useFeesCard, useHeatmapCard, useLeftTodayCard } from './insightHooks';
import { useCheckinPrompt, useLetterCard, useRegretCard, useUsdCard } from './insightBHooks';

vi.mock('./insightHooks');
vi.mock('./insightBHooks');

const ok = { pending: false, failed: false, retry: vi.fn() };
const loading = { pending: true, failed: false, retry: vi.fn() };
const failed = { pending: false, failed: true, retry: vi.fn() };
// Hook return values are partial fixtures; the cards only read what each test sets.
const set = (hook: unknown, value: object) => vi.mocked(hook as () => unknown).mockReturnValue(value);

const week = { start: '2026-02-06', end: '2026-02-12', next: '2026-02-19' };

// Loading and error faces are the same for every insight card: its own title, then a skeleton or the error.
const cards = [
  { name: 'fees', title: 'Bank fees', hook: useFeesCard, render: () => <FeesCard />, empty: { view: null } },
  { name: 'regret', title: 'Marked not worth it', hook: useRegretCard, render: () => <RegretCard month="2026-02" />, empty: { rows: undefined, categories: [] } },
  { name: 'check-in', title: 'Weekly check-in', hook: useCheckinPrompt, render: () => <CheckinPromptCard />, empty: { w: week, view: null } },
  { name: 'cash check', title: 'Cash check', hook: useCashCheckCard, render: () => <CashCheckCard />, empty: { view: null } },
  { name: 'usd', title: 'Months in USD', hook: useUsdCard, render: () => <UsdCard />, empty: { rows: null, empty: false } },
  { name: 'heatmap', title: 'Spending heatmap', hook: useHeatmapCard, render: () => <HeatmapCard month="2026-02" />, empty: { hidden: false, view: null, empty: false, currency: 'EGP' } },
  { name: 'left today', title: 'Left to spend today', hook: useLeftTodayCard, render: () => <LeftTodayCard month="2026-02" />, empty: { hidden: false, view: null, currency: 'EGP', k: 1 } },
];

describe.each(cards)('$name card', ({ title, hook, render, empty }) => {
  test('loading shows its title and a loading skeleton', () => {
    // Arrange
    set(hook, { ...empty, ...loading });
    // Act
    renderThemed(render());
    // Assert
    expect(screen.getByRole('region', { name: title }).querySelector('[role="status"]')).not.toBeNull();
  });

  test('error shows the error title and a retry button', () => {
    // Arrange
    set(hook, { ...empty, ...failed });
    // Act
    renderThemed(render());
    // Assert
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

describe('fees card', () => {
  const fee = (rows: Parameters<typeof feeMonths>[0]) => feeMonths(rows, '2026-02');

  test('data shows this month fee count', () => {
    // Arrange
    set(useFeesCard, { ...ok, view: fee([{ month: '2026-02', fees_egp: 30, fee_count: 2 }]), empty: false });
    // Act
    renderThemed(<FeesCard />);
    // Assert
    expect(screen.getByText('2 fees')).toBeInTheDocument();
  });

  test('empty shows the no-fees message', () => {
    // Arrange
    set(useFeesCard, { ...ok, view: fee([]), empty: true });
    // Act
    renderThemed(<FeesCard />);
    // Assert
    expect(screen.getByText('No bank fees in the last 6 months.')).toBeInTheDocument();
  });
});

describe('regret card', () => {
  test('data shows the purchase count of an uncategorised row', () => {
    // Arrange
    set(useRegretCard, { ...ok, rows: [{ categoryId: null, egp: 100, count: 2 }], categories: [] });
    // Act
    renderThemed(<RegretCard month="2026-02" />);
    // Assert
    expect(screen.getByText('Purchases: 2')).toBeInTheDocument();
  });

  test('empty names the month with nothing marked', () => {
    // Arrange
    set(useRegretCard, { ...ok, rows: [], categories: [] });
    // Act
    renderThemed(<RegretCard month="2026-02" />);
    // Assert
    expect(screen.getByText('Nothing marked not worth it in February 2026.')).toBeInTheDocument();
  });
});

describe('check-in card', () => {
  test('data (due) offers to start the check-in', () => {
    // Arrange
    set(useCheckinPrompt, { ...ok, w: week, view: { kind: 'due', streak: 0, count: 3, left: 3, resume: false } });
    // Act
    renderThemed(<CheckinPromptCard />);
    // Assert
    expect(screen.getByRole('link', { name: 'Start check-in' })).toBeInTheDocument();
  });

  test('empty says there is nothing to check', () => {
    // Arrange
    set(useCheckinPrompt, { ...ok, w: week, view: { kind: 'none', streak: 0 } });
    // Act
    renderThemed(<CheckinPromptCard />);
    // Assert
    expect(screen.getByText(/Nothing to check this week/)).toBeInTheDocument();
  });
});

describe('letter card', () => {
  const months = ['2026-01', '2026-02'];

  test('data shows the stored letter text', () => {
    // Arrange
    set(useLetterCard, { ...ok, months, shown: '2026-01', view: { kind: 'text', paragraphs: ['A calm month.'], lang: 'en', writtenOn: '2026-02-01T00:00:00Z', translated: false } });
    // Act
    renderThemed(<LetterCard month="2026-01" />);
    // Assert
    expect(screen.getByText('A calm month.')).toBeInTheDocument();
  });

  test('empty tells how to ask for the letter', () => {
    // Arrange
    set(useLetterCard, { ...ok, months, shown: '2026-01', view: { kind: 'none' } });
    // Act
    renderThemed(<LetterCard month="2026-01" />);
    // Assert
    expect(screen.getByText('No letter for January 2026 yet')).toBeInTheDocument();
  });

  test('loading shows a loading skeleton', () => {
    // Arrange
    set(useLetterCard, { ...loading, months, shown: '2026-01', view: null });
    // Act
    renderThemed(<LetterCard month="2026-01" />);
    // Assert
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  test('error shows the letter error title', () => {
    // Arrange
    set(useLetterCard, { ...failed, months, shown: '2026-01', view: null });
    // Act
    renderThemed(<LetterCard month="2026-01" />);
    // Assert
    expect(screen.getByText('Could not load the letter')).toBeInTheDocument();
  });
});

describe('usd card', () => {
  test('data shows a month row with its rate', () => {
    // Arrange
    set(useUsdCard, { ...ok, empty: false, rows: [{ month: '2026-02', egp: 1000, rate: 50, usd: 20, state: 'none' }] });
    // Act
    renderThemed(<UsdCard />);
    // Assert
    expect(screen.getByRole('cell', { name: 'February 2026' })).toBeInTheDocument();
  });

  test('empty says there are no months to show', () => {
    // Arrange
    set(useUsdCard, { ...ok, empty: true, rows: [] });
    // Act
    renderThemed(<UsdCard />);
    // Assert
    expect(screen.getByText('No months to show yet.')).toBeInTheDocument();
  });
});

describe('cash check card', () => {
  test('data shows an unlogged withdrawal', () => {
    // Arrange
    const check = { open: 1, left: 500, list: [{ id: 'a1', day: '2026-02-03', total: 500, logged: 0, left: 500 }] };
    set(useCashCheckCard, { ...ok, today: '2026-02-10', view: { check, pending: 0 } });
    // Act
    renderThemed(<CashCheckCard />);
    // Assert
    expect(screen.getByText('Not logged')).toBeInTheDocument();
  });

  test('empty says there were no ATM withdrawals', () => {
    // Arrange
    set(useCashCheckCard, { ...ok, today: '2026-02-10', view: { check: { open: 0, left: 0, list: [] }, pending: 0 } });
    // Act
    renderThemed(<CashCheckCard />);
    // Assert
    expect(screen.getByText('No ATM withdrawals in the last 30 days.')).toBeInTheDocument();
  });
});

describe('heatmap card', () => {
  const view = { cells: [{ day: 1, level: 1, spent: 50, future: false, today: false }], offset: 0, cuts: [100], now: 2, longest: 3, last: 1 };

  test('data shows the no-spend streak', () => {
    // Arrange
    set(useHeatmapCard, { ...ok, hidden: false, empty: false, view, currency: 'EGP' });
    // Act
    renderThemed(<HeatmapCard month="2026-02" />);
    // Assert
    expect(screen.getByText('No-spend streak now')).toBeInTheDocument();
  });

  test('empty says there is no spending yet', () => {
    // Arrange
    set(useHeatmapCard, { ...ok, hidden: false, empty: true, view, currency: 'EGP' });
    // Act
    renderThemed(<HeatmapCard month="2026-02" />);
    // Assert
    expect(screen.getByText('No spending this month yet.')).toBeInTheDocument();
  });

  test('hidden renders nothing', () => {
    // Arrange
    set(useHeatmapCard, { ...ok, hidden: true, empty: false, view: null, currency: 'EGP' });
    // Act
    const { container } = renderThemed(<HeatmapCard month="2026-02" />);
    // Assert
    expect(container).toBeEmptyDOMElement();
  });
});

describe('left today card', () => {
  const base = { ...ok, hidden: false, currency: 'EGP', k: 1 };

  test('data shows the amount per day', () => {
    // Arrange
    set(useLeftTodayCard, { ...base, view: { state: 'ok', budget: 3000, spent: 1000, today: 50, daysLeft: 10, perDay: 200 } });
    // Act
    renderThemed(<LeftTodayCard month="2026-02" />);
    // Assert
    expect(screen.getByText('per day')).toBeInTheDocument();
  });

  test('empty (no budgets) asks to set a budget', () => {
    // Arrange
    set(useLeftTodayCard, { ...base, view: { state: 'none' } });
    // Act
    renderThemed(<LeftTodayCard month="2026-02" />);
    // Assert
    expect(screen.getByText('No budgets set')).toBeInTheDocument();
  });

  test('hidden renders nothing', () => {
    // Arrange
    set(useLeftTodayCard, { ...base, hidden: true, view: null });
    // Act
    const { container } = renderThemed(<LeftTodayCard month="2026-02" />);
    // Assert
    expect(container).toBeEmptyDOMElement();
  });
});

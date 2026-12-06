import { fireEvent, screen } from '@testing-library/react';
import { BarChart, type BarPoint } from './BarChart';
import { ChartCard } from './ChartCard';
import { renderThemed } from './a.test-utils';

// jsdom has no ResizeObserver and no layout; the chart only needs the observer to exist.
beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
});
afterAll(() => vi.unstubAllGlobals());

const points: BarPoint[] = [
  { key: 'm1', value: 100, label: 'Jan 2026', tick: 'Jan' },
  { key: 'm2', value: 0, label: 'Feb 2026', tick: 'Feb' },
  { key: 'm3', value: 300, label: 'Mar 2026', tick: 'Mar' },
];
const chart = () => (
  <BarChart points={points} format={(v) => `EGP ${v}`} ariaLabel="Spending by month" help="Hover a bar" />
);

describe('BarChart', () => {
  it('has an accessible name', () => {
    // Arrange / Act
    renderThemed(chart());
    // Assert
    expect(screen.getByRole('img', { name: 'Spending by month' })).toBeInTheDocument();
  });

  it('shows the help text until a bar is selected', () => {
    // Arrange / Act
    renderThemed(chart());
    // Assert
    expect(screen.getByText('Hover a bar')).toBeInTheDocument();
  });

  it('is focusable', () => {
    // Arrange
    renderThemed(chart());
    // Act
    screen.getByRole('img').focus();
    // Assert
    expect(screen.getByRole('img')).toHaveFocus();
  });

  it('focus selects the first bar', () => {
    // Arrange
    renderThemed(chart());
    // Act
    fireEvent.focus(screen.getByRole('img'));
    // Assert
    expect(screen.getByText(/Jan 2026/)).toBeInTheDocument();
  });

  it('readout formats the value through format()', () => {
    // Arrange
    renderThemed(chart());
    // Act
    fireEvent.focus(screen.getByRole('img'));
    // Assert
    expect(screen.getByText('EGP 100')).toBeInTheDocument();
  });

  it('readout value is isolated left-to-right', () => {
    // Arrange
    renderThemed(chart());
    // Act
    fireEvent.focus(screen.getByRole('img'));
    // Assert
    expect(screen.getByText('EGP 100')).toHaveAttribute('dir', 'ltr');
  });

  it('ArrowRight moves to the next bar', () => {
    // Arrange
    renderThemed(chart());
    const el = screen.getByRole('img');
    fireEvent.focus(el);
    // Act
    fireEvent.keyDown(el, { key: 'ArrowRight' });
    // Assert
    expect(screen.getByText(/Feb 2026/)).toBeInTheDocument();
  });

  it('End selects the last bar', () => {
    // Arrange
    renderThemed(chart());
    const el = screen.getByRole('img');
    // Act
    fireEvent.keyDown(el, { key: 'End' });
    // Assert
    expect(screen.getByText(/Mar 2026/)).toBeInTheDocument();
  });

  it('Home selects the first bar', () => {
    // Arrange
    renderThemed(chart());
    const el = screen.getByRole('img');
    fireEvent.keyDown(el, { key: 'End' });
    // Act
    fireEvent.keyDown(el, { key: 'Home' });
    // Assert
    expect(screen.getByText(/Jan 2026/)).toBeInTheDocument();
  });

  it('ArrowRight on the last bar stays on it', () => {
    // Arrange
    renderThemed(chart());
    const el = screen.getByRole('img');
    fireEvent.keyDown(el, { key: 'End' });
    // Act
    fireEvent.keyDown(el, { key: 'ArrowRight' });
    // Assert
    expect(screen.getByText(/Mar 2026/)).toBeInTheDocument();
  });

  it('ArrowLeft on the first bar stays on it', () => {
    // Arrange
    renderThemed(chart());
    const el = screen.getByRole('img');
    fireEvent.focus(el);
    // Act
    fireEvent.keyDown(el, { key: 'ArrowLeft' });
    // Assert
    expect(screen.getByText(/Jan 2026/)).toBeInTheDocument();
  });

  it('RTL: ArrowLeft moves to the next bar', () => {
    // Arrange
    renderThemed(chart(), 'rtl');
    const el = screen.getByRole('img');
    fireEvent.focus(el);
    // Act
    fireEvent.keyDown(el, { key: 'ArrowLeft' });
    // Assert
    expect(screen.getByText(/Feb 2026/)).toBeInTheDocument();
  });

  it('a zero value is still selectable and shows its readout', () => {
    // Arrange
    renderThemed(chart());
    const el = screen.getByRole('img');
    fireEvent.focus(el);
    // Act
    fireEvent.keyDown(el, { key: 'ArrowRight' });
    // Assert
    expect(screen.getByText('EGP 0')).toBeInTheDocument();
  });

  it('other keys leave the selection alone', () => {
    // Arrange
    renderThemed(chart());
    const el = screen.getByRole('img');
    // Act
    fireEvent.keyDown(el, { key: 'a' });
    // Assert
    expect(screen.getByText('Hover a bar')).toBeInTheDocument();
  });

  it('the readout is a polite live region tied to the chart', () => {
    // Arrange / Act
    renderThemed(chart());
    // Assert
    expect(screen.getByRole('img')).toHaveAccessibleDescription('Hover a bar');
  });

  it('empty points do not crash', () => {
    // Arrange / Act
    renderThemed(<BarChart points={[]} format={String} ariaLabel="Empty chart" help="No data" />);
    // Assert
    expect(screen.getByRole('img', { name: 'Empty chart' })).toBeInTheDocument();
  });
});

describe('ChartCard', () => {
  const props = { title: 'Monthly', chart: <p>the chart</p>, table: <p>the table</p>, labels: { table: 'Show table', chart: 'Show chart' } };

  it('shows the chart first', () => {
    // Arrange / Act
    renderThemed(<ChartCard {...props} />);
    // Assert
    expect(screen.getByText('the chart')).toBeInTheDocument();
  });

  it('the button is named after the view it switches to', () => {
    // Arrange / Act
    renderThemed(<ChartCard {...props} />);
    // Assert
    expect(screen.getByRole('button', { name: 'Show table' })).toBeInTheDocument();
  });

  it('click switches to the table', () => {
    // Arrange
    renderThemed(<ChartCard {...props} />);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Show table' }));
    // Assert
    expect(screen.getByText('the table')).toBeInTheDocument();
  });

  it('table view hides the chart', () => {
    // Arrange
    renderThemed(<ChartCard {...props} />);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Show table' }));
    // Assert
    expect(screen.queryByText('the chart')).toBeNull();
  });

  it('second click switches back and relabels the button', () => {
    // Arrange
    renderThemed(<ChartCard {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show table' }));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Show chart' }));
    // Assert
    expect(screen.getByText('the chart')).toBeInTheDocument();
  });

  it('shows the sub text', () => {
    // Arrange / Act
    renderThemed(<ChartCard {...props} sub="Last 6 months" />);
    // Assert
    expect(screen.getByText('Last 6 months')).toBeInTheDocument();
  });

  it('title is the card heading', () => {
    // Arrange / Act
    renderThemed(<ChartCard {...props} />);
    // Assert
    expect(screen.getByRole('heading', { level: 2, name: 'Monthly' })).toBeInTheDocument();
  });

  it('empty shows the empty state instead of the chart', () => {
    // Arrange / Act
    renderThemed(<ChartCard {...props} empty={{ title: 'No data', body: 'Nothing yet' }} />);
    // Assert
    expect(screen.getByRole('heading', { name: 'No data' })).toBeInTheDocument();
  });

  it('empty has no switch button', () => {
    // Arrange / Act
    renderThemed(<ChartCard {...props} empty={{ title: 'No data' }} />);
    // Assert
    expect(screen.queryByRole('button')).toBeNull();
  });
});

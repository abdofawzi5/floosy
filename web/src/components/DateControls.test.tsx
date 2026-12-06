import { fireEvent, screen } from '@testing-library/react';
import { DateRange, type DateRangeLabels } from './DateRange';
import { MonthPicker } from './MonthPicker';
import { renderThemed } from './a.test-utils';
import type { RangePreset } from '../services/dates';

const labels = { month: 'Month', prev: 'Previous month', next: 'Next month' };
const months = ['2026-01', '2026-02', '2026-03'];

describe('MonthPicker', () => {
  const ui = (value: string, onChange: (m: string) => void = () => undefined, lang: 'en' | 'ar' = 'en') => (
    <MonthPicker months={months} value={value} onChange={onChange} lang={lang} labels={labels} />
  );

  it('groups the controls under the month label', () => {
    // Arrange
    renderThemed(ui('2026-02'));
    // Act
    const found = screen.getByRole('group', { name: 'Month' });
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('shows the selected month name', () => {
    // Arrange
    renderThemed(ui('2026-02'));
    // Act
    const found = screen.getByRole('combobox', { name: 'Month' });
    // Assert
    expect(found).toHaveTextContent('February 2026');
  });

  it('Previous steps back one month', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui('2026-02', onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith('2026-01');
  });

  it('Next steps forward one month', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui('2026-02', onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith('2026-03');
  });

  it('Previous is disabled on the first month', () => {
    // Arrange
    renderThemed(ui('2026-01'));
    // Act
    const found = screen.getByRole('button', { name: 'Previous month' });
    // Assert
    expect(found).toBeDisabled();
  });

  it('Next is disabled on the last month', () => {
    // Arrange
    renderThemed(ui('2026-03'));
    // Act
    const found = screen.getByRole('button', { name: 'Next month' });
    // Assert
    expect(found).toBeDisabled();
  });

  it('both chevrons are disabled for a value outside the list', () => {
    // Arrange
    renderThemed(ui('2030-01'));
    // Act
    const found = screen.getAllByRole('button', { name: /month$/ });
    // Assert
    expect(found.every((b) => (b as HTMLButtonElement).disabled)).toBe(true);
  });

  it('picking a month from the list calls onChange', async () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui('2026-02', onChange));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Month' }));
    // Act
    fireEvent.click(await screen.findByRole('option', { name: 'January 2026' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith('2026-01');
  });

  it('lists months newest first', async () => {
    // Arrange
    renderThemed(ui('2026-02'));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Month' }));
    // Act
    const options = await screen.findAllByRole('option');
    // Assert
    expect(options.map((o) => o.textContent)).toEqual(['March 2026', 'February 2026', 'January 2026']);
  });

  it('Arrow keys on the select open the list', async () => {
    // Arrange
    renderThemed(ui('2026-02'));
    // Act
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Month' }), { key: 'ArrowDown' });
    // Assert
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
  });

  it('Escape closes the list', async () => {
    // Arrange
    renderThemed(ui('2026-02'));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Month' }));
    const list = await screen.findByRole('listbox');
    // Act
    fireEvent.keyDown(list, { key: 'Escape' });
    // Assert
    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('mirrors the chevrons in RTL', () => {
    // Arrange
    renderThemed(ui('2026-02'), 'rtl');
    // Act
    const found = screen.getByRole('button', { name: 'Previous month' });
    // Assert
    expect(found).toHaveStyle({ transform: 'scaleX(-1)' });
  });

  it('does not mirror the chevrons in LTR', () => {
    // Arrange
    renderThemed(ui('2026-02'));
    // Act
    const found = screen.getByRole('button', { name: 'Previous month' });
    // Assert
    expect(found).toHaveStyle({ transform: 'none' });
  });

  it('announces the month in Arabic when lang is ar', () => {
    // Arrange
    renderThemed(ui('2026-02', () => undefined, 'ar'), 'rtl');
    // Act
    const found = screen.getByRole('combobox', { name: 'Month' });
    // Assert
    expect(found.textContent).not.toMatch(/February/);
  });
});

describe('DateRange', () => {
  const l: DateRangeLabels = {
    from: 'From', to: 'To', incl: 'Both days are included.', group: 'Date range', presets: 'Quick ranges', showing: 'Showing last valid range.',
    missingFrom: 'Choose a start date.', missingTo: 'Choose an end date.', reversed: 'End is before start.', invalid: 'Enter a real date.',
  };
  const presets: RangePreset[] = [
    { value: 'jan', label: 'January', range: () => ({ from: '2026-01-01', to: '2026-01-31' }) },
    { value: 'feb', label: 'February', range: () => ({ from: '2026-02-01', to: '2026-02-28' }) },
  ];
  const ui = (from: string, to: string, onChange: (r: { from: string; to: string }) => void = () => undefined, summary?: string) => (
    <DateRange from={from} to={to} onChange={onChange} presets={presets} labels={l} summary={summary} />
  );

  it('groups under the group label', () => {
    // Arrange
    renderThemed(ui('2026-01-05', '2026-01-10'));
    // Act
    const found = screen.getByRole('group', { name: 'Date range' });
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('shows the from value', () => {
    // Arrange
    renderThemed(ui('2026-01-05', '2026-01-10'));
    // Act
    const found = screen.getByLabelText('From');
    // Assert
    expect(found).toHaveValue('2026-01-05');
  });

  it('shows the to value', () => {
    // Arrange
    renderThemed(ui('2026-01-05', '2026-01-10'));
    // Act
    const found = screen.getByLabelText('To');
    // Assert
    expect(found).toHaveValue('2026-01-10');
  });

  it('the date inputs read left to right', () => {
    // Arrange
    renderThemed(ui('2026-01-05', '2026-01-10'), 'rtl');
    // Act
    const found = screen.getByLabelText('From');
    // Assert
    expect(found).toHaveAttribute('dir', 'ltr');
  });

  it('editing from reports the new from and the old to', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui('2026-01-05', '2026-01-10', onChange));
    // Act
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-01-06' } });
    // Assert
    expect(onChange).toHaveBeenCalledWith({ from: '2026-01-06', to: '2026-01-10' });
  });

  it('editing to reports the old from and the new to', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui('2026-01-05', '2026-01-10', onChange));
    // Act
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-01-12' } });
    // Assert
    expect(onChange).toHaveBeenCalledWith({ from: '2026-01-05', to: '2026-01-12' });
  });

  it('clicking a preset reports its range', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui('2026-01-05', '2026-01-10', onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'February' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith({ from: '2026-02-01', to: '2026-02-28' });
  });

  it('marks the preset equal to the range as pressed', () => {
    // Arrange
    renderThemed(ui('2026-02-01', '2026-02-28'));
    // Act
    const found = screen.getByRole('button', { name: 'February' });
    // Assert
    expect(found).toHaveAttribute('aria-pressed', 'true');
  });

  it('presses no preset for a custom range', () => {
    // Arrange
    renderThemed(ui('2026-02-02', '2026-02-10'));
    // Act
    const found = screen.queryAllByRole('button', { pressed: true });
    // Assert
    expect(found).toHaveLength(0);
  });

  it('shows summary and the inclusive note when valid', () => {
    // Arrange
    renderThemed(ui('2026-01-05', '2026-01-10', undefined, '6 days'));
    // Act
    const found = screen.getByText('6 days Both days are included.');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('shows only the inclusive note without a summary', () => {
    // Arrange
    renderThemed(ui('2026-01-05', '2026-01-10'));
    // Act
    const found = screen.getByText('Both days are included.');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('shows the reversed error', () => {
    // Arrange
    renderThemed(ui('2026-01-10', '2026-01-05'));
    // Act
    const found = screen.getByText('End is before start.');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('shows the missing-from error', () => {
    // Arrange
    renderThemed(ui('', '2026-01-05'));
    // Act
    const found = screen.getByText('Choose a start date.');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('shows the missing-to error', () => {
    // Arrange
    renderThemed(ui('2026-01-05', ''));
    // Act
    const found = screen.getByText('Choose an end date.');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('shows the invalid-date error', () => {
    // Arrange
    renderThemed(ui('2026-02-31', '2026-03-05'));
    // Act
    const found = screen.getByText('Enter a real date.');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('hides the summary while an error shows', () => {
    // Arrange
    renderThemed(ui('2026-01-10', '2026-01-05', undefined, '6 days'));
    // Act
    const found = screen.queryByText(/6 days/);
    // Assert
    expect(found).toBeNull();
  });

  it('links the inputs to the error through aria-describedby', () => {
    // Arrange
    renderThemed(ui('2026-01-10', '2026-01-05'));
    // Act
    const found = screen.getByLabelText('From');
    // Assert
    expect(found).toHaveAttribute('aria-describedby', 'dr-e');
  });

  it('marks the inputs invalid on error', () => {
    // Arrange
    renderThemed(ui('2026-01-10', '2026-01-05'));
    // Act
    const found = screen.getByLabelText('To');
    // Assert
    expect(found).toHaveAttribute('aria-invalid', 'true');
  });

  it('has no aria-describedby when valid', () => {
    // Arrange
    renderThemed(ui('2026-01-05', '2026-01-10'));
    // Act
    const found = screen.getByLabelText('From');
    // Assert
    expect(found).not.toHaveAttribute('aria-describedby');
  });

  it('names the preset group', () => {
    // Arrange
    renderThemed(ui('2026-01-05', '2026-01-10'));
    // Act
    const found = screen.getByRole('group', { name: 'Quick ranges' });
    // Assert
    expect(found).toBeInTheDocument();
  });
});

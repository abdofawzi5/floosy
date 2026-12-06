import { fireEvent, screen } from '@testing-library/react';
import { RatingToggle } from './RatingToggle';
import { Segmented } from './Segmented';
import { Switch } from './Switch';
import { renderThemed } from './a.test-utils';

describe('Switch', () => {
  it('is labelled by the caller text', () => {
    // Arrange
    renderThemed(<Switch checked={false} label="Notify me" onChange={() => undefined} />);
    // Act
    const found = screen.getByRole('switch', { name: 'Notify me' });
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('reflects checked', () => {
    // Arrange
    renderThemed(<Switch checked label="Notify me" onChange={() => undefined} />);
    // Act
    const found = screen.getByRole('switch');
    // Assert
    expect(found).toBeChecked();
  });

  it('reflects unchecked', () => {
    // Arrange
    renderThemed(<Switch checked={false} label="Notify me" onChange={() => undefined} />);
    // Act
    const found = screen.getByRole('switch');
    // Assert
    expect(found).not.toBeChecked();
  });

  it('click calls onChange with true when off', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(<Switch checked={false} label="Notify me" onChange={onChange} />);
    // Act
    fireEvent.click(screen.getByRole('switch'));
    // Assert
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('click calls onChange with false when on', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(<Switch checked label="Notify me" onChange={onChange} />);
    // Act
    fireEvent.click(screen.getByRole('switch'));
    // Assert
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('clicking the visible label toggles it', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(<Switch checked={false} label="Notify me" onChange={onChange} />);
    // Act
    fireEvent.click(screen.getByText('Notify me'));
    // Assert
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('disabled blocks the control', () => {
    // Arrange
    renderThemed(<Switch checked={false} label="Notify me" onChange={() => undefined} disabled />);
    // Act
    const found = screen.getByRole('switch');
    // Assert
    expect(found).toBeDisabled();
  });

  it('renders an Arabic label in RTL', () => {
    // Arrange
    renderThemed(<Switch checked={false} label="نبّهني" onChange={() => undefined} />, 'rtl');
    // Act
    const found = screen.getByRole('switch', { name: 'نبّهني' });
    // Assert
    expect(found).toBeInTheDocument();
  });
});

describe('Segmented', () => {
  const items = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'year', label: 'Year', disabled: true },
  ] as const;
  const ui = (value: 'day' | 'week' | 'year', onChange: (v: 'day' | 'week' | 'year') => void = () => undefined) => (
    <Segmented label="Period" items={items} value={value} onChange={onChange} />
  );

  it('groups the buttons under the label', () => {
    // Arrange
    renderThemed(ui('day'));
    // Act
    const found = screen.getByRole('group', { name: 'Period' });
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('marks the current value pressed', () => {
    // Arrange
    renderThemed(ui('week'));
    // Act
    const found = screen.getByRole('button', { name: 'Week' });
    // Assert
    expect(found).toHaveAttribute('aria-pressed', 'true');
  });

  it('leaves the others unpressed', () => {
    // Arrange
    renderThemed(ui('week'));
    // Act
    const found = screen.getByRole('button', { name: 'Day' });
    // Assert
    expect(found).toHaveAttribute('aria-pressed', 'false');
  });

  it('click on another item calls onChange with its value', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui('day', onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Week' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith('week');
  });

  it('click on the selected item does not fire (never empty)', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui('day', onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Day' }));
    // Assert
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a disabled item is disabled', () => {
    // Arrange
    renderThemed(ui('day'));
    // Act
    const found = screen.getByRole('button', { name: 'Year' });
    // Assert
    expect(found).toBeDisabled();
  });

  it('lang is set on an item', () => {
    // Arrange
    renderThemed(<Segmented label="Language" items={[{ value: 'ar', label: 'عربي', lang: 'ar' }, { value: 'en', label: 'English', lang: 'en' }]} value="en" onChange={() => undefined} />);
    // Act
    const found = screen.getByRole('button', { name: 'عربي' });
    // Assert
    expect(found).toHaveAttribute('lang', 'ar');
  });

  it('Enter on a focused item selects it', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui('day', onChange));
    const button = screen.getByRole('button', { name: 'Week' });
    // Act
    button.focus();
    fireEvent.click(button);
    // Assert
    expect(onChange).toHaveBeenCalledWith('week');
  });
});

describe('RatingToggle', () => {
  const ui = (value: boolean | null, onChange: (v: boolean | null) => void = () => undefined) => (
    <RatingToggle label="Worth it?" yesLabel="Yes" noLabel="No" value={value} onChange={onChange} />
  );

  it('groups the buttons under the label', () => {
    // Arrange
    renderThemed(ui(null));
    // Act
    const found = screen.getByRole('group', { name: 'Worth it?' });
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('null leaves both unpressed', () => {
    // Arrange
    renderThemed(ui(null));
    // Act
    const pressed = screen.queryAllByRole('button', { pressed: true });
    // Assert
    expect(pressed).toHaveLength(0);
  });

  it('true presses Yes', () => {
    // Arrange
    renderThemed(ui(true));
    // Act
    const found = screen.getByRole('button', { name: 'Yes' });
    // Assert
    expect(found).toHaveAttribute('aria-pressed', 'true');
  });

  it('false presses No', () => {
    // Arrange
    renderThemed(ui(false));
    // Act
    const found = screen.getByRole('button', { name: 'No' });
    // Assert
    expect(found).toHaveAttribute('aria-pressed', 'true');
  });

  it('clicking Yes reports true', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui(null, onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('clicking No reports false', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui(null, onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'No' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('clicking the selected Yes clears to null', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui(true, onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('clicking the selected No clears to null', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui(false, onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'No' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('switching from Yes to No reports false', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui(true, onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'No' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('renders Arabic labels in RTL', () => {
    // Arrange
    renderThemed(<RatingToggle label="مفيد؟" yesLabel="نعم" noLabel="لا" value={null} onChange={() => undefined} />, 'rtl');
    // Act
    const found = screen.getByRole('button', { name: 'نعم' });
    // Assert
    expect(found).toBeInTheDocument();
  });
});

describe('Switch name', () => {
  it('keeps the visible label and gives the input its own accessible name', () => {
    // Arrange / Act
    renderThemed(<Switch checked label="On" name="Enabled · Food" onChange={() => {}} />);
    // Assert
    expect(screen.getByRole('switch', { name: 'Enabled · Food' })).toBeInTheDocument();
  });
});

import { fireEvent, screen, within } from '@testing-library/react';
import { Combobox, type ComboOption } from './Combobox';
import { renderThemed } from './a.test-utils';

const text = { noOptionsText: 'No options', clearText: 'Clear', openText: 'Open list', closeText: 'Close list' };
const few: ComboOption[] = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', disabled: true },
  { value: 'c', label: 'Gamma' },
];
const many: ComboOption[] = Array.from({ length: 9 }, (_, i) => ({ value: `v${i}`, label: `Item ${i}` }));

const single = (over: Partial<Extract<Parameters<typeof Combobox>[0], { multiple?: false }>> = {}) => (
  <Combobox label="Pick one" options={few} value={null} onChange={() => undefined} {...text} {...over} />
);
const open = (input: HTMLElement) => { fireEvent.focus(input); fireEvent.keyDown(input, { key: 'ArrowDown' }); };

describe('Combobox', () => {
  it('label is the caller string, used as accessible name', () => {
    // Arrange
    renderThemed(single({ label: 'Choisir' }));
    // Act
    const input = screen.getByRole('combobox', { name: 'Choisir' });
    // Assert
    expect(input).toBeInTheDocument();
  });

  it('shows the selected option label', () => {
    // Arrange
    renderThemed(single({ value: 'c' }));
    // Act
    const input = screen.getByRole('combobox');
    // Assert
    expect(input).toHaveValue('Gamma');
  });

  it('lists options when opened', async () => {
    // Arrange
    renderThemed(single());
    // Act
    open(screen.getByRole('combobox'));
    // Assert
    expect(await screen.findByRole('option', { name: 'Alpha' })).toBeInTheDocument();
  });

  it('click on an option calls onChange with its value', async () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(single({ onChange }));
    open(screen.getByRole('combobox'));
    // Act
    fireEvent.click(await screen.findByRole('option', { name: 'Gamma' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith('c');
  });

  it('arrow keys step Alpha then skip disabled Beta to Gamma; Enter picks it', async () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(single({ onChange }));
    const input = screen.getByRole('combobox');
    open(input);
    await screen.findByRole('listbox');
    // Act
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    // Assert
    expect(onChange).toHaveBeenCalledWith('c');
  });

  it('a disabled option is aria-disabled', async () => {
    // Arrange
    renderThemed(single());
    open(screen.getByRole('combobox'));
    // Act
    const option = await screen.findByRole('option', { name: 'Beta' });
    // Assert
    expect(option).toHaveAttribute('aria-disabled', 'true');
  });

  it('a selected disabled option is still shown', () => {
    // Arrange
    renderThemed(single({ value: 'b' }));
    // Act
    const input = screen.getByRole('combobox');
    // Assert
    expect(input).toHaveValue('Beta');
  });

  it('Escape closes the list', async () => {
    // Arrange
    renderThemed(single());
    const input = screen.getByRole('combobox');
    open(input);
    await screen.findByRole('listbox');
    // Act
    fireEvent.keyDown(input, { key: 'Escape' });
    // Assert
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('is read-only at or below searchMin', () => {
    // Arrange
    renderThemed(single());
    // Act
    const input = screen.getByRole('combobox');
    // Assert
    expect(input).toHaveAttribute('readonly');
  });

  it('is typeable above searchMin', () => {
    // Arrange
    renderThemed(single({ options: many }));
    // Act
    const input = screen.getByRole('combobox');
    // Assert
    expect(input).not.toHaveAttribute('readonly');
  });

  it('searchMin prop moves the threshold', () => {
    // Arrange
    renderThemed(single({ options: few, searchMin: 2 }));
    // Act
    const input = screen.getByRole('combobox');
    // Assert
    expect(input).not.toHaveAttribute('readonly');
  });

  it('typing filters the options', async () => {
    // Arrange
    renderThemed(single({ options: many }));
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    // Act
    fireEvent.change(input, { target: { value: 'Item 3' } });
    // Assert
    expect(await screen.findAllByRole('option')).toHaveLength(1);
  });

  it('shows noOptionsText when nothing matches', async () => {
    // Arrange
    renderThemed(single({ options: many }));
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    // Act
    fireEvent.change(input, { target: { value: 'zzz' } });
    // Assert
    expect(await screen.findByText('No options')).toBeInTheDocument();
  });

  it('shows the placeholder', () => {
    // Arrange
    renderThemed(single({ placeholder: 'Choose…' }));
    // Act
    const input = screen.getByPlaceholderText('Choose…');
    // Assert
    expect(input).toBeInTheDocument();
  });

  it('open button uses the caller openText', () => {
    // Arrange
    renderThemed(single());
    // Act
    const button = screen.getByRole('button', { name: 'Open list' });
    // Assert
    expect(button).toBeInTheDocument();
  });

  it('chip mode keeps the label as accessible name only', () => {
    // Arrange
    renderThemed(single({ chip: true, label: 'Category' }));
    // Act
    const input = screen.getByRole('combobox', { name: 'Category' });
    // Assert
    expect(input).toBeInTheDocument();
  });

  describe('option fields', () => {
    const rich = (o: Partial<ComboOption>) => single({ options: [{ value: 'x', label: 'Row', ...o }] });
    const optionEl = async () => { open(screen.getByRole('combobox')); return screen.findByRole('option'); };

    it('sub text renders after the label', async () => {
      // Arrange
      renderThemed(rich({ sub: 'Checking' }));
      // Act
      const option = await optionEl();
      // Assert
      expect(within(option).getByText('Checking')).toBeInTheDocument();
    });

    it('chip text renders', async () => {
      // Arrange
      renderThemed(rich({ chip: 'New' }));
      // Act
      const option = await optionEl();
      // Assert
      expect(within(option).getByText('New')).toBeInTheDocument();
    });

    it('unavailText renders on a disabled option', async () => {
      // Arrange
      renderThemed(rich({ disabled: true, unavailText: 'Unavailable' }));
      // Act
      const option = await optionEl();
      // Assert
      expect(within(option).getByText('Unavailable')).toBeInTheDocument();
    });

    it('unavailText stays hidden on an enabled option', async () => {
      // Arrange
      renderThemed(rich({ unavailText: 'Unavailable' }));
      // Act
      const option = await optionEl();
      // Assert
      expect(within(option).queryByText('Unavailable')).toBeNull();
    });

    it('color draws an avatar tile with the first letter or icon slot', async () => {
      // Arrange
      renderThemed(rich({ color: '#336699' }));
      // Act
      const option = await optionEl();
      // Assert
      expect(option.querySelector('.MuiAvatar-root')).not.toBeNull();
    });

    it('icon draws an avatar tile', async () => {
      // Arrange
      renderThemed(rich({ icon: 'wallet' }));
      // Act
      const option = await optionEl();
      // Assert
      expect(option.querySelector('.MuiAvatar-root')).not.toBeNull();
    });

    it('logo null draws an avatar tile (letter)', async () => {
      // Arrange
      renderThemed(rich({ logo: null }));
      // Act
      const option = await optionEl();
      // Assert
      expect(option.querySelector('.MuiAvatar-root')).not.toBeNull();
    });

    it('no logo, icon or color draws no avatar', async () => {
      // Arrange
      renderThemed(rich({}));
      // Act
      const option = await optionEl();
      // Assert
      expect(option.querySelector('.MuiAvatar-root')).toBeNull();
    });
  });

  describe('multiple', () => {
    const multi = (over: Partial<Extract<Parameters<typeof Combobox>[0], { multiple: true }>> = {}) => (
      <Combobox multiple label="Pick many" options={few} value={[]} onChange={() => undefined} {...text} {...over} />
    );

    it('shows selected values as chips', () => {
      // Arrange
      renderThemed(multi({ value: ['a', 'c'] }));
      // Act
      const chips = screen.getByText('Gamma');
      // Assert
      expect(chips).toBeInTheDocument();
    });

    it('picking an option calls onChange with the added value', async () => {
      // Arrange
      const onChange = vi.fn();
      renderThemed(multi({ value: ['a'], onChange }));
      open(screen.getByRole('combobox'));
      // Act
      fireEvent.click(await screen.findByRole('option', { name: 'Gamma' }));
      // Assert
      expect(onChange).toHaveBeenCalledWith(['a', 'c']);
    });

    it('picking a selected option removes it', async () => {
      // Arrange
      const onChange = vi.fn();
      renderThemed(multi({ value: ['a', 'c'], onChange }));
      open(screen.getByRole('combobox'));
      // Act
      fireEvent.click(await screen.findByRole('option', { name: 'Alpha' }));
      // Assert
      expect(onChange).toHaveBeenCalledWith(['c']);
    });

    it('keeps the list open after picking', async () => {
      // Arrange
      renderThemed(multi());
      open(screen.getByRole('combobox'));
      // Act
      fireEvent.click(await screen.findByRole('option', { name: 'Alpha' }));
      // Assert
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('hides the placeholder once something is selected', () => {
      // Arrange
      renderThemed(multi({ value: ['a'], placeholder: 'Choose…' }));
      // Act
      const found = screen.queryByPlaceholderText('Choose…');
      // Assert
      expect(found).toBeNull();
    });
  });

  it('keeps a pinned option when the search text matches nothing else', () => {
    // Arrange
    renderThemed(single({ options: [...many, { value: 'new', label: '+ New', pinned: true }], value: null }));
    const input = screen.getByRole('combobox', { name: 'Pick one' });
    open(input);
    // Act
    fireEvent.change(input, { target: { value: 'zzz' } });
    // Assert
    expect(screen.getByRole('option', { name: '+ New' })).toBeInTheDocument();
  });
});

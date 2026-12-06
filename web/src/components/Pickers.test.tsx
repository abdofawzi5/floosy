import { fireEvent, screen } from '@testing-library/react';
import { ColorField, type ColorFieldProps } from './ColorField';
import { IconPicker, type IconPickerProps } from './IconPicker';
import { colorFieldStrings, iconPickerStrings } from '../i18n/pickers';
import { translate } from '../i18n/useT';
import { renderThemed } from './a.test-utils';

const tColor: ColorFieldProps['t'] = (k, v) => translate(colorFieldStrings, 'en', k, v);
const tIcon: IconPickerProps['t'] = (k, v) => translate(iconPickerStrings, 'en', k, v);

const colorField = (over: Partial<ColorFieldProps> = {}) => (
  <ColorField name="cat" value={{ color: 1, hex: null }} onChange={() => undefined} t={tColor} {...over} />
);

describe('ColorField', () => {
  it('is a group named by the legend', () => {
    // Arrange / Act
    renderThemed(colorField());
    // Assert
    expect(screen.getByRole('group', { name: 'Colour' })).toBeInTheDocument();
  });

  it('offers 10 presets plus Custom', () => {
    // Arrange / Act
    renderThemed(colorField());
    // Assert
    expect(screen.getAllByRole('radio')).toHaveLength(11);
  });

  it('each preset has a text name', () => {
    // Arrange / Act
    renderThemed(colorField());
    // Assert
    expect(screen.getByRole('radio', { name: 'Teal' })).toBeInTheDocument();
  });

  it('the current preset is checked', () => {
    // Arrange / Act
    renderThemed(colorField({ value: { color: 1, hex: null } }));
    // Assert
    expect(screen.getByRole('radio', { name: 'Green' })).toBeChecked();
  });

  it('choosing a preset reports its index and no hex', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(colorField({ onChange }));
    // Act
    fireEvent.click(screen.getByRole('radio', { name: 'Red' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith({ color: 6, hex: null });
  });

  it('choosing Custom reports the default hex', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(colorField({ onChange }));
    // Act
    fireEvent.click(screen.getByRole('radio', { name: 'Custom colour' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith({ color: 1, hex: '#3A7BD5' });
  });

  it('no hex input while a preset is chosen', () => {
    // Arrange / Act
    renderThemed(colorField());
    // Assert
    expect(screen.queryByLabelText('Hex colour')).toBeNull();
  });

  it('custom colour shows the hex input with its value', () => {
    // Arrange / Act
    renderThemed(colorField({ value: { color: 1, hex: '#112233' } }));
    // Assert
    expect(screen.getByLabelText('Hex colour')).toHaveValue('#112233');
  });

  it('the hex input is left-to-right', () => {
    // Arrange / Act
    renderThemed(colorField({ value: { color: 1, hex: '#112233' } }), 'rtl');
    // Assert
    expect(screen.getByLabelText('Hex colour')).toHaveAttribute('dir', 'ltr');
  });

  it('typing a valid hex reports it upper-cased', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(colorField({ value: { color: 1, hex: '#112233' }, onChange }));
    // Act
    fireEvent.change(screen.getByLabelText('Hex colour'), { target: { value: '#abcdef' } });
    // Assert
    expect(onChange).toHaveBeenCalledWith({ color: 1, hex: '#ABCDEF' });
  });

  it('typing an invalid hex does not call onChange', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(colorField({ value: { color: 1, hex: '#112233' }, onChange }));
    // Act
    fireEvent.change(screen.getByLabelText('Hex colour'), { target: { value: '#12' } });
    // Assert
    expect(onChange).not.toHaveBeenCalled();
  });

  it('an invalid hex shows the error text', () => {
    // Arrange
    renderThemed(colorField({ value: { color: 1, hex: '#112233' } }));
    // Act
    fireEvent.change(screen.getByLabelText('Hex colour'), { target: { value: 'nope' } });
    // Assert
    expect(screen.getByText(/Enter a colour like/)).toBeInTheDocument();
  });

  it('an invalid hex marks the input invalid', () => {
    // Arrange
    renderThemed(colorField({ value: { color: 1, hex: '#112233' } }));
    // Act
    fireEvent.change(screen.getByLabelText('Hex colour'), { target: { value: 'nope' } });
    // Assert
    expect(screen.getByLabelText('Hex colour')).toBeInvalid();
  });

  it('onValidChange reports false for an invalid hex', () => {
    // Arrange
    const onValidChange = vi.fn();
    renderThemed(colorField({ value: { color: 1, hex: '#112233' }, onValidChange }));
    // Act
    fireEvent.change(screen.getByLabelText('Hex colour'), { target: { value: 'nope' } });
    // Assert
    expect(onValidChange).toHaveBeenLastCalledWith(false);
  });

  it('onValidChange reports true when a preset is chosen', () => {
    // Arrange
    const onValidChange = vi.fn();
    renderThemed(colorField({ onValidChange }));
    // Act
    fireEvent.click(screen.getByRole('radio', { name: 'Blue' }));
    // Assert
    expect(onValidChange).toHaveBeenLastCalledWith(true);
  });

  it('warns about a pale custom colour', () => {
    // Arrange / Act
    renderThemed(colorField({ value: { color: 1, hex: '#FFFFEE' } }));
    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Pale on the light theme');
  });

  it('warns about a very dark custom colour', () => {
    // Arrange / Act
    renderThemed(colorField({ value: { color: 1, hex: '#000000' } }));
    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Very dark on the dark theme');
  });

  it('warns when close to another item colour, naming it', () => {
    // Arrange / Act
    renderThemed(colorField({ value: { color: 1, hex: '#336699' }, others: [{ name: 'Food', color: null, hex: '#336699' }] }));
    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Very close to the colour of Food');
  });

  it('says which other items use the same preset', () => {
    // Arrange / Act
    renderThemed(colorField({ others: [{ name: 'Food', color: 1, hex: null }, { name: 'Bills', color: 2, hex: null }] }));
    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Also used by Food');
  });

  it('no warnings for a fine custom colour', () => {
    // Arrange / Act
    renderThemed(colorField({ value: { color: 1, hex: '#3A7BD5' } }));
    // Assert
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('renders in RTL with the text from the table', () => {
    // Arrange
    const tAr: ColorFieldProps['t'] = (k, v) => translate(colorFieldStrings, 'ar', k, v);
    // Act
    renderThemed(colorField({ t: tAr }), 'rtl');
    // Assert
    expect(screen.getByRole('group', { name: 'اللون' })).toBeInTheDocument();
  });
});

const suggested = [
  { value: 'cart', label: 'Cart' },
  { value: 'car', label: 'Car' },
  { value: 'gift', label: 'Gift' },
];
const picker = (over: Partial<IconPickerProps> = {}) => (
  <IconPicker open current={null} onPick={() => undefined} onClose={() => undefined} suggested={suggested} t={tIcon} closeLabel="Close dialog" cancelLabel="Cancel" {...over} />
);

describe('IconPicker', () => {
  it('closed renders nothing', () => {
    // Arrange / Act
    renderThemed(picker({ open: false }));
    // Assert
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('open is a dialog named by the title', async () => {
    // Arrange / Act
    renderThemed(picker());
    // Assert
    expect(await screen.findByRole('dialog', { name: 'Choose an icon' })).toBeInTheDocument();
  });

  it('lists the suggested icons with their labels', async () => {
    // Arrange / Act
    renderThemed(picker());
    // Assert
    expect(await screen.findByRole('option', { name: 'Cart' })).toBeInTheDocument();
  });

  it('the current icon is selected', async () => {
    // Arrange / Act
    renderThemed(picker({ current: 'car' }));
    // Assert
    expect(await screen.findByRole('option', { name: 'Car' })).toHaveAttribute('aria-selected', 'true');
  });

  it('the old alias of the current icon is selected too', async () => {
    // Arrange / Act
    renderThemed(picker({ current: 'cart' }));
    // Assert
    expect(await screen.findByRole('option', { name: 'Cart' })).toHaveAttribute('aria-selected', 'true');
  });

  it('Select is disabled until an icon is picked', async () => {
    // Arrange / Act
    renderThemed(picker());
    // Assert
    expect(await screen.findByRole('button', { name: 'Select' })).toBeDisabled();
  });

  it('clicking an icon enables Select', async () => {
    // Arrange
    renderThemed(picker());
    // Act
    fireEvent.click(await screen.findByRole('option', { name: 'Gift' }));
    // Assert
    expect(screen.getByRole('button', { name: 'Select' })).toBeEnabled();
  });

  it('Select calls onPick with the stored name', async () => {
    // Arrange
    const onPick = vi.fn();
    renderThemed(picker({ onPick }));
    fireEvent.click(await screen.findByRole('option', { name: 'Gift' }));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Select' }));
    // Assert
    expect(onPick).toHaveBeenCalledWith('gift');
  });

  it('shows the selected icon name', async () => {
    // Arrange
    renderThemed(picker());
    // Act
    fireEvent.click(await screen.findByRole('option', { name: 'Gift' }));
    // Assert
    expect(screen.getByText('Selected: Gift')).toBeInTheDocument();
  });

  it('Cancel calls onClose', async () => {
    // Arrange
    const onClose = vi.fn();
    renderThemed(picker({ onClose }));
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    // Assert
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('loads the full library and shows the All icons section', async () => {
    // Arrange / Act
    renderThemed(picker());
    // Assert
    expect(await screen.findByRole('heading', { name: 'All icons' })).toBeInTheDocument();
  });

  it('searching shows a results section', async () => {
    // Arrange
    renderThemed(picker());
    await screen.findByRole('heading', { name: 'All icons' });
    // Act
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'gift' } });
    // Assert
    expect(await screen.findByRole('heading', { name: 'Results' })).toBeInTheDocument();
  });

  it('a search with no match shows the empty state and Clear search', async () => {
    // Arrange
    renderThemed(picker());
    await screen.findByRole('heading', { name: 'All icons' });
    // Act
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzzzqqqq' } });
    // Assert
    expect(await screen.findByRole('heading', { name: 'No icons match' })).toBeInTheDocument();
  });

  it('Clear search resets the query', async () => {
    // Arrange
    renderThemed(picker());
    await screen.findByRole('heading', { name: 'All icons' });
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzzzqqqq' } });
    // Act
    await screen.findByRole('heading', { name: 'No icons match' });
    fireEvent.click(screen.getAllByRole('button', { name: 'Clear search' })[1] as HTMLElement);
    // Assert
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('Enter in the search box is cancelled so a surrounding form does not submit', async () => {
    // Arrange
    renderThemed(picker());
    const box = await screen.findByRole('searchbox');
    // Act
    const notCancelled = fireEvent.keyDown(box, { key: 'Enter' });
    // Assert
    expect(notCancelled).toBe(false);
  });

  it('exactly one icon cell is tabbable (roving tabindex)', async () => {
    // Arrange / Act
    renderThemed(picker({ current: 'car' }));
    await screen.findByRole('heading', { name: 'All icons' });
    // Assert
    expect(document.querySelectorAll('[data-icon][tabindex="0"]')).toHaveLength(1);
  });

  it('renders in RTL', async () => {
    // Arrange
    const tAr: IconPickerProps['t'] = (k, v) => translate(iconPickerStrings, 'ar', k, v);
    // Act
    renderThemed(picker({ t: tAr }), 'rtl');
    // Assert
    expect(await screen.findByRole('dialog', { name: 'اختر أيقونة' })).toBeInTheDocument();
  });
});

import { fireEvent, screen } from '@testing-library/react';
import { CategoryChip } from './CategoryChip';
import { Chip } from './Chip';
import { TagChip } from './TagChip';
import { TagToggles, type TagToggle } from './TagToggles';
import { renderThemed } from './a.test-utils';

const icon = <svg data-testid="glyph" />;

describe('Chip', () => {
  it('renders its label', () => {
    // Arrange
    renderThemed(<Chip label="Groceries" />);
    // Act
    const found = screen.getByText('Groceries');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('renders the icon', () => {
    // Arrange
    renderThemed(<Chip label="Groceries" icon={icon} />);
    // Act
    const found = screen.getByTestId('glyph');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('is not a button without onClick', () => {
    // Arrange
    renderThemed(<Chip label="Groceries" />);
    // Act
    const found = screen.queryByRole('button');
    // Assert
    expect(found).toBeNull();
  });

  it('click fires onClick', () => {
    // Arrange
    const onClick = vi.fn();
    renderThemed(<Chip label="Groceries" onClick={onClick} />);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Groceries' }));
    // Assert
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('Enter on a clickable chip fires onClick', () => {
    // Arrange
    const onClick = vi.fn();
    renderThemed(<Chip label="Groceries" onClick={onClick} />);
    // Act
    fireEvent.keyDown(screen.getByRole('button', { name: 'Groceries' }), { key: 'Enter' });
    // Assert
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('remove control is named by removeLabel', () => {
    // Arrange
    renderThemed(<Chip label="Groceries" onRemove={() => undefined} removeLabel="Remove Groceries" />);
    // Act
    const found = screen.getByTitle('Remove Groceries');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('the remove control is a labelled button and the chip itself is not one', () => {
    // Arrange
    renderThemed(<Chip label="Groceries" onRemove={() => undefined} removeLabel="Remove Groceries" />);
    // Act
    const buttons = screen.getAllByRole('button');
    // Assert
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Remove Groceries']);
  });

  it('a disabled chip disables its remove button', () => {
    // Arrange
    renderThemed(<Chip label="Groceries" disabled onRemove={() => undefined} removeLabel="Remove Groceries" />);
    // Act
    const button = screen.getByRole('button', { name: 'Remove Groceries' });
    // Assert
    expect(button).toBeDisabled();
  });

  it('remove icon click fires onRemove', () => {
    // Arrange
    const onRemove = vi.fn();
    renderThemed(<Chip label="Groceries" onRemove={onRemove} removeLabel="Remove Groceries" />);
    // Act
    fireEvent.click(screen.getByTitle('Remove Groceries'));
    // Assert
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('Delete key fires onRemove', () => {
    // Arrange
    const onRemove = vi.fn();
    renderThemed(<Chip label="Groceries" onClick={() => undefined} onRemove={onRemove} />);
    // Act
    fireEvent.keyUp(screen.getByRole('button', { name: 'Groceries' }), { key: 'Delete' });
    // Assert
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('pressed is exposed as aria-pressed', () => {
    // Arrange
    renderThemed(<Chip label="Groceries" onClick={() => undefined} pressed />);
    // Act
    const found = screen.getByRole('button', { name: 'Groceries' });
    // Assert
    expect(found).toHaveAttribute('aria-pressed', 'true');
  });

  it('selected adds the selected class', () => {
    // Arrange
    renderThemed(<Chip label="Groceries" selected />);
    // Act
    const found = screen.getByText('Groceries').closest('.MuiChip-root');
    // Assert
    expect(found).toHaveClass('Mui-selected');
  });

  it('title becomes the tooltip attribute', () => {
    // Arrange
    renderThemed(<Chip label="Groceries" title="Hint" />);
    // Act
    const found = screen.getByTitle('Hint');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('renders Arabic text in RTL', () => {
    // Arrange
    renderThemed(<Chip label="بقالة" />, 'rtl');
    // Act
    const found = screen.getByText('بقالة');
    // Assert
    expect(found).toBeInTheDocument();
  });
});

describe('Chip filter style', () => {
  it('a selected colour chip swaps its icon for a check', () => {
    // Arrange
    renderThemed(<Chip label="Trip" color="#6250d6" icon={icon} selected pressed onClick={() => undefined} />);
    // Act
    const found = screen.queryByTestId('glyph');
    // Assert
    expect(found).toBeNull();
  });

  it('an unselected colour chip keeps its icon', () => {
    // Arrange
    renderThemed(<Chip label="Trip" color="#6250d6" icon={icon} pressed={false} onClick={() => undefined} />);
    // Act
    const found = screen.getByTestId('glyph');
    // Assert
    expect(found).toBeInTheDocument();
  });
});

describe('CategoryChip', () => {
  it('shows just the name when enabled', () => {
    // Arrange
    renderThemed(<CategoryChip name="Food" />);
    // Act
    const found = screen.getByText('Food');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('appends the disabled label', () => {
    // Arrange
    renderThemed(<CategoryChip name="Food" disabledLabel="Off" />);
    // Act
    const found = screen.getByText('Food · Off');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('renders the icon', () => {
    // Arrange
    renderThemed(<CategoryChip name="Food" icon={icon} />);
    // Act
    const found = screen.getByTestId('glyph');
    // Assert
    expect(found).toBeInTheDocument();
  });
});

describe('TagChip', () => {
  it('shows just the name by default', () => {
    // Arrange
    renderThemed(<TagChip name="Trip" />);
    // Act
    const found = screen.getByText('Trip');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('joins the inherited text, outside text and disabled label', () => {
    // Arrange
    renderThemed(<TagChip name="Trip" fromText="From Food" outsideText="Outside range" disabledLabel="Off" />);
    // Act
    const found = screen.getByText('Trip · From Food · Outside range · Off');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('uses the inherited text as the tooltip', () => {
    // Arrange
    renderThemed(<TagChip name="Trip" fromText="From Food" />);
    // Act
    const found = screen.getByTitle('From Food');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('uses the outside text as the tooltip', () => {
    // Arrange
    renderThemed(<TagChip name="Trip" outsideText="Outside range" />);
    // Act
    const found = screen.getByTitle('Outside range');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('click fires onClick', () => {
    // Arrange
    const onClick = vi.fn();
    renderThemed(<TagChip name="Trip" onClick={onClick} />);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Trip' }));
    // Assert
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('pressed shows aria-pressed', () => {
    // Arrange
    renderThemed(<TagChip name="Trip" pressed onClick={() => undefined} />);
    // Act
    const found = screen.getByRole('button', { name: 'Trip' });
    // Assert
    expect(found).toHaveAttribute('aria-pressed', 'true');
  });

  it('with onRemove renders a remove control named by removeLabel', () => {
    // Arrange
    renderThemed(<TagChip name="Trip" fromText="From Food" onRemove={() => undefined} removeLabel="Remove tag Trip" />);
    // Act
    const found = screen.getByTitle('Remove tag Trip');
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('remove click calls onRemove', () => {
    // Arrange
    const onRemove = vi.fn();
    renderThemed(<TagChip name="Trip" onRemove={onRemove} removeLabel="Remove tag Trip" />);
    // Act
    fireEvent.click(screen.getByTitle('Remove tag Trip'));
    // Assert
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('struck draws a line through the name', () => {
    // Arrange
    renderThemed(<TagChip struck name="Trip" />);
    // Act
    const found = screen.getByText('Trip');
    // Assert
    expect(found).toHaveStyle({ textDecoration: 'line-through' });
  });

  it('disabled stops pointer events on the chip, X included', () => {
    // Arrange
    renderThemed(<TagChip disabled name="Trip" onRemove={() => undefined} removeLabel="Remove tag Trip" />);
    // Act
    const root = screen.getByTitle('Remove tag Trip').closest('.MuiChip-root');
    // Assert
    expect(root).toHaveStyle({ pointerEvents: 'none' });
  });
});

describe('TagToggles', () => {
  const tags: TagToggle[] = [{ id: 't1', name: 'Trip' }, { id: 't2', name: 'Gift' }];
  const ui = (selected: string[], onChange: (n: Set<string>) => void = () => undefined) => (
    <TagToggles label="Tags" tags={tags} selected={new Set(selected)} onChange={onChange} />
  );

  it('groups the chips under the label', () => {
    // Arrange
    renderThemed(ui([]));
    // Act
    const found = screen.getByRole('group', { name: 'Tags' });
    // Assert
    expect(found).toBeInTheDocument();
  });

  it('renders one button per tag', () => {
    // Arrange
    renderThemed(ui([]));
    // Act
    const found = screen.getAllByRole('button');
    // Assert
    expect(found).toHaveLength(2);
  });

  it('marks selected tags as pressed', () => {
    // Arrange
    renderThemed(ui(['t2']));
    // Act
    const found = screen.getByRole('button', { name: 'Gift' });
    // Assert
    expect(found).toHaveAttribute('aria-pressed', 'true');
  });

  it('leaves other tags unpressed', () => {
    // Arrange
    renderThemed(ui(['t2']));
    // Act
    const found = screen.getByRole('button', { name: 'Trip' });
    // Assert
    expect(found).toHaveAttribute('aria-pressed', 'false');
  });

  it('clicking an unselected tag adds it', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui(['t2'], onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Trip' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith(new Set(['t2', 't1']));
  });

  it('clicking a selected tag removes it', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(ui(['t1', 't2'], onChange));
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Trip' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith(new Set(['t2']));
  });

  it('does not mutate the selected set it was given', () => {
    // Arrange
    const selected = new Set(['t1']);
    renderThemed(<TagToggles label="Tags" tags={tags} selected={selected} onChange={() => undefined} />);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Trip' }));
    // Assert
    expect([...selected]).toEqual(['t1']);
  });

  it('renders no buttons for an empty list', () => {
    // Arrange
    renderThemed(<TagToggles label="Tags" tags={[]} selected={new Set()} onChange={() => undefined} />);
    // Act
    const found = screen.queryAllByRole('button');
    // Assert
    expect(found).toHaveLength(0);
  });
});

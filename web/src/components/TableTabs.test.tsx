import { fireEvent, screen, within } from '@testing-library/react';
import { DataTable } from './DataTable';
import { Tabs } from './Tabs';
import { renderThemed } from './a.test-utils';

const heads = ['Name', 'Amount'];
const rows = [['Shop A', '10.00'], ['Shop B', '20.00']];

const setCompact = (compact: boolean) => {
  window.matchMedia = ((query: string) => ({
    matches: compact, media: query, onchange: null,
    addEventListener: () => undefined, removeEventListener: () => undefined,
    addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => false,
  })) as typeof window.matchMedia;
};
afterEach(() => setCompact(false));

describe('DataTable row action', () => {
  const act = (extra: object = {}) => {
    const onRowClick = vi.fn();
    renderThemed(<DataTable caption="Spend" heads={heads} rows={rows} onRowClick={onRowClick} rowLabel={(r) => `Open ${r}`} {...extra} />);
    return onRowClick;
  };

  it('the row button calls onRowClick with the row index', () => {
    // Arrange
    setCompact(false);
    const onRowClick = act();
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Open 1' }));
    // Assert
    expect(onRowClick).toHaveBeenCalledWith(1);
  });

  it('compact card mode has the row button too', () => {
    // Arrange
    setCompact(true);
    const onRowClick = act();
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Open 0' }));
    // Assert
    expect(onRowClick).toHaveBeenCalledWith(0);
  });

  it('a disabled row has no button', () => {
    // Arrange / Act
    setCompact(false);
    act({ rowDisabled: (r: number) => r === 1 });
    // Assert
    expect(screen.queryByRole('button', { name: 'Open 1' })).toBeNull();
  });

  it('without onRowClick there are no buttons', () => {
    // Arrange / Act
    setCompact(false);
    renderThemed(<DataTable caption="Spend" heads={heads} rows={rows} />);
    // Assert
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('DataTable', () => {
  it('wide screen renders a table with the caption', () => {
    // Arrange
    setCompact(false);
    // Act
    renderThemed(<DataTable caption="Spend" heads={heads} rows={rows} />);
    // Assert
    expect(screen.getByRole('table', { name: 'Spend' })).toBeInTheDocument();
  });

  it('column headers have scope col', () => {
    // Arrange
    setCompact(false);
    // Act
    renderThemed(<DataTable caption="Spend" heads={heads} rows={rows} />);
    // Assert
    expect(screen.getByRole('columnheader', { name: 'Amount' })).toHaveAttribute('scope', 'col');
  });

  it('renders one body row per data row plus the head row', () => {
    // Arrange
    setCompact(false);
    // Act
    renderThemed(<DataTable caption="Spend" heads={heads} rows={rows} />);
    // Assert
    expect(screen.getAllByRole('row')).toHaveLength(3);
  });

  it('numeric columns are aligned to the inline end', () => {
    // Arrange
    setCompact(false);
    // Act
    renderThemed(<DataTable caption="Spend" heads={heads} rows={rows} numericCols={[1]} />);
    // Assert
    expect(screen.getByRole('columnheader', { name: 'Amount' })).toHaveStyle({ textAlign: 'end' });
  });

  it('cells can hold nodes', () => {
    // Arrange
    setCompact(false);
    // Act
    renderThemed(<DataTable caption="Spend" heads={['A']} rows={[[<b key="k">bold</b>]]} />);
    // Assert
    expect(screen.getByRole('cell')).toContainElement(screen.getByText('bold'));
  });

  it('empty rows still render the headers', () => {
    // Arrange
    setCompact(false);
    // Act
    renderThemed(<DataTable caption="Spend" heads={heads} rows={[]} />);
    // Assert
    expect(screen.getAllByRole('row')).toHaveLength(1);
  });

  it('narrow screen renders a labelled list instead of a table', () => {
    // Arrange
    setCompact(true);
    // Act
    renderThemed(<DataTable caption="Spend" heads={heads} rows={rows} />);
    // Assert
    expect(screen.getByRole('list', { name: 'Spend' })).toBeInTheDocument();
  });

  it('narrow screen has no table role', () => {
    // Arrange
    setCompact(true);
    // Act
    renderThemed(<DataTable caption="Spend" heads={heads} rows={rows} />);
    // Assert
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('narrow screen: each row is a card item', () => {
    // Arrange
    setCompact(true);
    // Act
    renderThemed(<DataTable caption="Spend" heads={heads} rows={rows} />);
    // Assert
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('narrow screen: each value shows with its column name', () => {
    // Arrange
    setCompact(true);
    renderThemed(<DataTable caption="Spend" heads={heads} rows={rows} />);
    // Act
    const first = within(screen.getAllByRole('listitem')[0] as HTMLElement);
    // Assert
    expect(first.getByText('Amount')).toBeInTheDocument();
  });
});

describe('Tabs', () => {
  const items = [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }, { id: 'c', label: 'Gamma' }];

  it('tablist has the accessible name', () => {
    // Arrange / Act
    renderThemed(<Tabs label="Sections" items={items} active="a" onChange={() => undefined} />);
    // Assert
    expect(screen.getByRole('tablist', { name: 'Sections' })).toBeInTheDocument();
  });

  it('active tab is selected', () => {
    // Arrange / Act
    renderThemed(<Tabs label="S" items={items} active="b" onChange={() => undefined} />);
    // Assert
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveAttribute('aria-selected', 'true');
  });

  it('other tabs are not selected', () => {
    // Arrange / Act
    renderThemed(<Tabs label="S" items={items} active="b" onChange={() => undefined} />);
    // Assert
    expect(screen.getByRole('tab', { name: 'Alpha' })).toHaveAttribute('aria-selected', 'false');
  });

  it('click calls onChange with the tab id', () => {
    // Arrange
    const onChange = vi.fn();
    renderThemed(<Tabs label="S" items={items} active="a" onChange={onChange} />);
    // Act
    fireEvent.click(screen.getByRole('tab', { name: 'Gamma' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith('c');
  });

  it('ArrowRight moves focus to the next tab', () => {
    // Arrange
    renderThemed(<Tabs label="S" items={items} active="a" onChange={() => undefined} />);
    const first = screen.getByRole('tab', { name: 'Alpha' });
    first.focus();
    // Act
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    // Assert
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveFocus();
  });

  it('End moves focus to the last tab', () => {
    // Arrange
    renderThemed(<Tabs label="S" items={items} active="a" onChange={() => undefined} />);
    const first = screen.getByRole('tab', { name: 'Alpha' });
    first.focus();
    // Act
    fireEvent.keyDown(first, { key: 'End' });
    // Assert
    expect(screen.getByRole('tab', { name: 'Gamma' })).toHaveFocus();
  });

  it('RTL: ArrowLeft moves focus to the next tab', () => {
    // Arrange
    renderThemed(<Tabs label="S" items={items} active="a" onChange={() => undefined} />, 'rtl');
    const first = screen.getByRole('tab', { name: 'Alpha' });
    first.focus();
    // Act
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    // Assert
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveFocus();
  });
});

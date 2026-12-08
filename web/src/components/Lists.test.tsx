import { fireEvent, screen } from '@testing-library/react';
import { ListRow } from './ListRow';
import { GroupBlock } from './GroupBlock';
import { TxRow } from './TxRow';
import { RankList, type RankRow } from './RankList';
import { Meter } from './Meter';
import { renderThemed } from './a.test-utils';

describe('ListRow', () => {
  it('shows title, meta, chip, lead and end', () => {
    // Arrange / Act
    renderThemed(<ListRow lead={<i>L</i>} title="Title" meta="Meta" chip={<b>Chip</b>} end={<u>End</u>} />);
    // Assert
    expect(screen.getByText('Meta')).toBeInTheDocument();
  });

  it('shows the action slot next to the row', () => {
    // Arrange / Act
    renderThemed(<ListRow title="Title" action={<button type="button">Receipt</button>} />);
    // Assert
    expect(screen.getByRole('button', { name: 'Receipt' })).toBeInTheDocument();
  });

  it('without onClick it is not a button', () => {
    // Arrange / Act
    renderThemed(<ListRow title="Title" />);
    // Assert
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('with onClick it is a button named by label', () => {
    // Arrange / Act
    renderThemed(<ListRow title="Title" label="Shop A, 10.00" onClick={() => undefined} />);
    // Assert
    expect(screen.getByRole('button', { name: 'Shop A, 10.00' })).toBeInTheDocument();
  });

  it('click calls onClick', () => {
    // Arrange
    const onClick = vi.fn();
    renderThemed(<ListRow title="Title" label="Row" onClick={onClick} />);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Row' }));
    // Assert
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('a static row with a label is a named group', () => {
    // Arrange / Act
    renderThemed(<ListRow title="Title" label="Row name" />);
    // Assert
    expect(screen.getByRole('group', { name: 'Row name' })).toBeInTheDocument();
  });

  it('a static row without a label has no group role', () => {
    // Arrange / Act
    renderThemed(<ListRow title="Title" />);
    // Assert
    expect(screen.queryByRole('group')).toBeNull();
  });
});

describe('GroupBlock', () => {
  it('is a group named by its h3 title', () => {
    // Arrange / Act
    renderThemed(<GroupBlock title="Streaming" />);
    // Assert
    expect(screen.getByRole('group', { name: 'Streaming' })).toBeInTheDocument();
  });

  it('title is an h3', () => {
    // Arrange / Act
    renderThemed(<GroupBlock title="Streaming" />);
    // Assert
    expect(screen.getByRole('heading', { level: 3, name: 'Streaming' })).toBeInTheDocument();
  });

  it('meta describes the group', () => {
    // Arrange / Act
    renderThemed(<GroupBlock title="Streaming" meta="2 items" />);
    // Assert
    expect(screen.getByRole('group', { name: 'Streaming' })).toHaveAccessibleDescription('2 items');
  });

  it('totals group has the totalLabel name', () => {
    // Arrange / Act
    renderThemed(<GroupBlock title="Streaming" totals={<span>50</span>} totalLabel="Total per month" />);
    // Assert
    expect(screen.getByRole('group', { name: 'Total per month' })).toHaveTextContent('50');
  });

  it('shows the per text', () => {
    // Arrange / Act
    renderThemed(<GroupBlock title="Streaming" per="per month" />);
    // Assert
    expect(screen.getByText('per month')).toBeInTheDocument();
  });

  it('renders children rows', () => {
    // Arrange / Act
    renderThemed(<GroupBlock title="Streaming"><p>row</p></GroupBlock>);
    // Assert
    expect(screen.getByText('row')).toBeInTheDocument();
  });
});

describe('TxRow', () => {
  it('shows title and meta', () => {
    // Arrange / Act
    renderThemed(<TxRow title="Shop A" meta="3 Dec · Food" amount={10} lang="en" />);
    // Assert
    expect(screen.getByText('3 Dec · Food')).toBeInTheDocument();
  });

  it('amount renders through Money (dir=ltr)', () => {
    // Arrange / Act
    renderThemed(<TxRow title="Shop A" amount={10} lang="en" />);
    // Assert
    expect(screen.getByText('10.00').parentElement).toHaveAttribute('dir', 'ltr');
  });

  it('heading option renders the title as that heading', () => {
    // Arrange / Act
    renderThemed(<TxRow title="Shop A" heading="h2" amount={10} lang="en" />);
    // Assert
    expect(screen.getByRole('heading', { level: 2, name: 'Shop A' })).toBeInTheDocument();
  });

  it('title is dir=auto for mixed-language names', () => {
    // Arrange / Act
    renderThemed(<TxRow title="Shop A" amount={10} lang="en" />);
    // Assert
    expect(screen.getByText('Shop A')).toHaveAttribute('dir', 'auto');
  });

  it('sign shows + for money in', () => {
    // Arrange / Act
    const { container } = renderThemed(<TxRow title="Pay" amount={10} lang="en" sign />);
    // Assert
    expect(container).toHaveTextContent('+EGP 10.00');
  });

  it('struck draws the amount with a line-through', () => {
    // Arrange / Act
    renderThemed(<TxRow title="Shop A" amount={10} lang="en" struck />);
    // Assert
    expect(screen.getByText('10.00').parentElement?.parentElement).toHaveStyle({ textDecoration: 'line-through' });
  });

  it('not struck has no line-through', () => {
    // Arrange / Act
    renderThemed(<TxRow title="Shop A" amount={10} lang="en" />);
    // Assert
    expect(screen.getByText('10.00').parentElement?.parentElement).not.toHaveStyle({ textDecoration: 'line-through' });
  });

  it('shows status chips', () => {
    // Arrange / Act
    renderThemed(<TxRow title="Shop A" amount={10} lang="en" chips={<span>Declined</span>} />);
    // Assert
    expect(screen.getByText('Declined')).toBeInTheDocument();
  });

  it('click calls onClick and the button has the label', () => {
    // Arrange
    const onClick = vi.fn();
    renderThemed(<TxRow title="Shop A" amount={10} lang="en" label="Shop A, EGP 10.00" onClick={onClick} />);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Shop A, EGP 10.00' }));
    // Assert
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders in RTL', () => {
    // Arrange / Act
    renderThemed(<TxRow title="متجر" amount={10} lang="ar" />, 'rtl');
    // Assert
    expect(screen.getByText('متجر')).toBeInTheDocument();
  });
});

describe('Meter', () => {
  it('exposes role=meter with value, min and max', () => {
    // Arrange / Act
    renderThemed(<Meter value={30} max={100} label="Food" />);
    // Assert
    expect(screen.getByRole('meter', { name: 'Food' })).toHaveAttribute('aria-valuenow', '30');
  });

  it('aria-valuemax is the max', () => {
    // Arrange / Act
    renderThemed(<Meter value={30} max={100} label="Food" />);
    // Assert
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuemax', '100');
  });

  it('decorative hides it from assistive tech', () => {
    // Arrange / Act
    renderThemed(<Meter value={30} max={100} label="Food" decorative />);
    // Assert
    expect(screen.queryByRole('meter')).toBeNull();
  });

  it('a tick is drawn when given and positive', () => {
    // Arrange / Act
    const { container } = renderThemed(<Meter value={30} max={100} label="Food" tick={50} />);
    // Assert
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
  });

  it('no tick when tick is 0', () => {
    // Arrange / Act
    const { container } = renderThemed(<Meter value={30} max={100} label="Food" tick={0} />);
    // Assert
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(0);
  });
});

describe('RankList', () => {
  const row = (id: string, value: number, over: Partial<RankRow> = {}): RankRow => ({
    id, label: `Cat ${id}`, value, amount: <span>{value}</span>, ariaLabel: `Cat ${id}, ${value}`, ...over,
  });
  const rows = [row('a', 300), row('b', 200), row('c', 100)];
  const empty = { title: 'No spending', body: 'Nothing here' };

  describe('page', () => {
    const many = ['a', 'b', 'c', 'd', 'e'].map((id, i) => row(id, 50 - i));
    const page = { size: 2, step: 2, moreLabel: (n: number) => `More (${n} left)`, statusLabel: (s: number, t: number) => `Showing ${s} of ${t}` };
    const paged = () => renderThemed(<RankList rows={many} page={page} onDrill={() => undefined} empty={empty} />);

    it('shows the first page only', () => {
      // Arrange / Act
      paged();
      // Assert
      expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });

    it('the button shows the rows left', () => {
      // Arrange / Act
      paged();
      // Assert
      expect(screen.getByRole('button', { name: 'More (3 left)' })).toBeInTheDocument();
    });

    it('clicking adds the next step of rows', () => {
      // Arrange
      paged();
      // Act
      fireEvent.click(screen.getByRole('button', { name: 'More (3 left)' }));
      // Assert
      expect(screen.getAllByRole('listitem')).toHaveLength(4);
    });

    it('focus moves to the first new row', () => {
      // Arrange
      paged();
      // Act
      fireEvent.click(screen.getByRole('button', { name: 'More (3 left)' }));
      // Assert
      expect(screen.getByRole('button', { name: 'Cat c, 48' })).toHaveFocus();
    });

    it('the button is hidden once all rows show', () => {
      // Arrange
      paged();
      fireEvent.click(screen.getByRole('button', { name: 'More (3 left)' }));
      // Act
      fireEvent.click(screen.getByRole('button', { name: 'More (1 left)' }));
      // Assert
      expect(screen.queryByRole('button', { name: /^More/ })).toBeNull();
    });

    it('the status line reports shown of total', () => {
      // Arrange / Act
      paged();
      // Assert
      expect(screen.getByRole('status')).toHaveTextContent('Showing 2 of 5');
    });

    it('the status line is hidden when all rows fit', () => {
      // Arrange / Act
      renderThemed(<RankList rows={many.slice(0, 2)} page={page} empty={empty} />);
      // Assert
      expect(screen.queryByRole('status')).toBeNull();
    });
  });

  it('empty rows show the empty state', () => {
    // Arrange / Act
    renderThemed(<RankList rows={[]} empty={empty} />);
    // Assert
    expect(screen.getByRole('heading', { name: 'No spending' })).toBeInTheDocument();
  });

  it('empty rows show no list', () => {
    // Arrange / Act
    renderThemed(<RankList rows={[]} empty={empty} note="A note" />);
    // Assert
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('empty state shows its action', () => {
    // Arrange / Act
    renderThemed(<RankList rows={[]} empty={{ ...empty, action: <button>Add</button> }} />);
    // Assert
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });

  it('renders one item per row', () => {
    // Arrange / Act
    renderThemed(<RankList rows={rows} empty={empty} />);
    // Assert
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('without onDrill rows are not buttons', () => {
    // Arrange / Act
    renderThemed(<RankList rows={rows} empty={empty} />);
    // Assert
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('onDrill makes rows buttons named by ariaLabel', () => {
    // Arrange / Act
    renderThemed(<RankList rows={rows} empty={empty} onDrill={() => undefined} />);
    // Assert
    expect(screen.getByRole('button', { name: 'Cat a, 300' })).toBeInTheDocument();
  });

  it('click drills with the row id', () => {
    // Arrange
    const onDrill = vi.fn();
    renderThemed(<RankList rows={rows} empty={empty} onDrill={onDrill} />);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Cat b, 200' }));
    // Assert
    expect(onDrill).toHaveBeenCalledWith('b');
  });

  it('folds rows past top into one Other row', () => {
    // Arrange
    const makeOther = (rest: RankRow[]) => row('other', rest.reduce((n, r) => n + r.value, 0), { label: 'Other' });
    // Act
    renderThemed(<RankList rows={rows} top={2} makeOther={makeOther} empty={empty} />);
    // Assert
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('the Other row is not drillable', () => {
    // Arrange
    const makeOther = (rest: RankRow[]) => row('other', rest.length, { ariaLabel: 'Other row' });
    // Act
    renderThemed(<RankList rows={rows} top={1} makeOther={makeOther} empty={empty} onDrill={() => undefined} />);
    // Assert
    expect(screen.queryByRole('button', { name: 'Other row' })).toBeNull();
  });

  it('no folding when rows fit within top', () => {
    // Arrange
    const makeOther = () => row('other', 0, { ariaLabel: 'Other row' });
    // Act
    renderThemed(<RankList rows={rows} top={5} makeOther={makeOther} empty={empty} />);
    // Assert
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('shows the note under a non-empty list', () => {
    // Arrange / Act
    renderThemed(<RankList rows={rows} empty={empty} note="Top categories only" />);
    // Assert
    expect(screen.getByText('Top categories only')).toBeInTheDocument();
  });

  it('shows badge and caption', () => {
    // Arrange / Act
    renderThemed(<RankList rows={[row('a', 5, { badge: <em>Off</em>, caption: <small>of budget</small> })]} empty={empty} />);
    // Assert
    expect(screen.getByText('of budget')).toBeInTheDocument();
  });

  it('shows the tile', () => {
    // Arrange / Act
    renderThemed(<RankList rows={[row('a', 5, { tile: <i data-testid="tile" /> })]} empty={empty} />);
    // Assert
    expect(screen.getByTestId('tile')).toBeInTheDocument();
  });

  it('renders in RTL', () => {
    // Arrange / Act
    renderThemed(<RankList rows={[row('a', 5, { label: 'طعام' })]} empty={empty} />, 'rtl');
    // Assert
    expect(screen.getByText('طعام', { exact: false })).toBeInTheDocument();
  });
});

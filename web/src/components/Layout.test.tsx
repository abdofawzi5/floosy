import { fireEvent, screen } from '@testing-library/react';
import { PageHeader } from './PageHeader';
import { Card } from './Card';
import { KpiCard } from './KpiCard';
import { Disclosure } from './Disclosure';
import { Field, type FieldControlProps } from './Field';
import { renderThemed } from './a.test-utils';

describe('PageHeader', () => {
  it('title is the one h1', () => {
    // Arrange / Act
    renderThemed(<PageHeader title="Overview" />);
    // Assert
    expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
  });

  it('shows the month node', () => {
    // Arrange / Act
    renderThemed(<PageHeader title="T" month={<span>May 2026</span>} />);
    // Assert
    expect(screen.getByText('May 2026')).toBeInTheDocument();
  });

  it('shows the actions', () => {
    // Arrange / Act
    renderThemed(<PageHeader title="T" actions={<button>Export</button>} />);
    // Assert
    expect(screen.getByRole('button', { name: 'Export' })).toBeInTheDocument();
  });

  it('shows the freshness text', () => {
    // Arrange / Act
    renderThemed(<PageHeader title="T" updated="Updated 3 Dec" />);
    // Assert
    expect(screen.getByText('Updated 3 Dec')).toBeInTheDocument();
  });

  it('renders in RTL', () => {
    // Arrange / Act
    renderThemed(<PageHeader title="نظرة عامة" />, 'rtl');
    // Assert
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('نظرة عامة');
  });
});

describe('Card', () => {
  it('is a section named by its h2 title', () => {
    // Arrange / Act
    renderThemed(<Card title="Spending">body</Card>);
    // Assert
    expect(screen.getByRole('region', { name: 'Spending' })).toBeInTheDocument();
  });

  it('title is an h2', () => {
    // Arrange / Act
    renderThemed(<Card title="Spending" />);
    // Assert
    expect(screen.getByRole('heading', { level: 2, name: 'Spending' })).toBeInTheDocument();
  });

  it('renders children', () => {
    // Arrange / Act
    renderThemed(<Card>Inside</Card>);
    // Assert
    expect(screen.getByText('Inside')).toBeInTheDocument();
  });

  it('renders the action node', () => {
    // Arrange / Act
    renderThemed(<Card title="T" action={<a href="#x">See all</a>} />);
    // Assert
    expect(screen.getByRole('link', { name: 'See all' })).toBeInTheDocument();
  });

  it('without a title there is no heading', () => {
    // Arrange / Act
    renderThemed(<Card>Inside</Card>);
    // Assert
    expect(screen.queryByRole('heading')).toBeNull();
  });
});

describe('KpiCard', () => {
  it('shows label and value', () => {
    // Arrange / Act
    renderThemed(<KpiCard label="Spent" value="42" />);
    // Assert
    expect(screen.getByText('Spent')).toBeInTheDocument();
  });

  it('shows the value node', () => {
    // Arrange / Act
    renderThemed(<KpiCard label="Spent" value={<b>42</b>} />);
    // Assert
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('shows the hint', () => {
    // Arrange / Act
    renderThemed(<KpiCard label="L" value="1" hint="vs last month" />);
    // Assert
    expect(screen.getByText('vs last month')).toBeInTheDocument();
  });

  it('shows the chip node', () => {
    // Arrange / Act
    renderThemed(<KpiCard label="L" value="1" chip={<span>+5%</span>} />);
    // Assert
    expect(screen.getByText('+5%')).toBeInTheDocument();
  });

  it('with href the whole card is one link', () => {
    // Arrange / Act
    renderThemed(<KpiCard label="Spent" value="42" href="#transactions" />);
    // Assert
    expect(screen.getByRole('link', { name: /Spent/ })).toHaveAttribute('href', '#transactions');
  });

  it('without href there is no link', () => {
    // Arrange / Act
    renderThemed(<KpiCard label="Spent" value="42" />);
    // Assert
    expect(screen.queryByRole('link')).toBeNull();
  });
});

describe('Disclosure', () => {
  it('starts closed', () => {
    // Arrange / Act
    renderThemed(<Disclosure label="More">Hidden</Disclosure>);
    // Assert
    expect(screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('defaultOpen starts open', () => {
    // Arrange / Act
    renderThemed(<Disclosure label="More" defaultOpen>Shown</Disclosure>);
    // Assert
    expect(screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('click opens it', () => {
    // Arrange
    renderThemed(<Disclosure label="More">Hidden</Disclosure>);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    // Assert
    expect(screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('aria-controls points at the panel', () => {
    // Arrange / Act
    renderThemed(<Disclosure label="More">Panel text</Disclosure>);
    // Assert
    const id = screen.getByRole('button', { name: 'More' }).getAttribute('aria-controls');
    expect(document.getElementById(id ?? '')).toHaveTextContent('Panel text');
  });

  it('onToggle gets the new state', () => {
    // Arrange
    const onToggle = vi.fn();
    renderThemed(<Disclosure label="More" onToggle={onToggle}>x</Disclosure>);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    // Assert
    expect(onToggle).toHaveBeenCalledWith(true);
  });
});

describe('Field', () => {
  const control = (p: FieldControlProps) => <input {...p} />;

  it('label is tied to the control', () => {
    // Arrange / Act
    renderThemed(<Field id="amt" label="Amount" control={control} />);
    // Assert
    expect(screen.getByLabelText('Amount')).toBeInTheDocument();
  });

  it('valid field has no aria-describedby', () => {
    // Arrange / Act
    renderThemed(<Field id="amt" label="Amount" control={control} />);
    // Assert
    expect(screen.getByLabelText('Amount')).not.toHaveAttribute('aria-describedby');
  });

  it('help describes the control', () => {
    // Arrange / Act
    renderThemed(<Field id="amt" label="Amount" help="In pounds" control={control} />);
    // Assert
    expect(screen.getByLabelText('Amount')).toHaveAccessibleDescription('In pounds');
  });

  it('error is an alert and describes the control', () => {
    // Arrange / Act
    renderThemed(<Field id="amt" label="Amount" error="Required" control={control} />);
    // Assert
    expect(screen.getByLabelText('Amount')).toHaveAccessibleDescription('Required');
  });

  it('error renders as role=alert', () => {
    // Arrange / Act
    renderThemed(<Field id="amt" label="Amount" error="Required" control={control} />);
    // Assert
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
  });

  it('error sets aria-invalid', () => {
    // Arrange / Act
    renderThemed(<Field id="amt" label="Amount" error="Required" control={control} />);
    // Assert
    expect(screen.getByLabelText('Amount')).toHaveAttribute('aria-invalid', 'true');
  });

  it('empty error string means valid', () => {
    // Arrange / Act
    renderThemed(<Field id="amt" label="Amount" error="" control={control} />);
    // Assert
    expect(screen.getByLabelText('Amount')).toHaveAttribute('aria-invalid', 'false');
  });

  it('bankSaid slot is rendered and described', () => {
    // Arrange / Act
    renderThemed(<Field id="amt" label="Amount" bankSaid={<span>Bank said: shop</span>} control={control} />);
    // Assert
    expect(screen.getByLabelText('Amount')).toHaveAccessibleDescription('Bank said: shop');
  });

  it('help, bankSaid and error all describe the control', () => {
    // Arrange / Act
    renderThemed(<Field id="amt" label="Amount" help="H" bankSaid={<span>B</span>} error="E" control={control} />);
    // Assert
    expect(screen.getByLabelText('Amount')).toHaveAttribute('aria-describedby', 'amt-h amt-bs amt-e');
  });
});

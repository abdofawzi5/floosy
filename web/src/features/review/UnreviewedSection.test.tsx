import { fireEvent, screen } from '@testing-library/react';
import { renderThemed } from '../../components/a.test-utils';
import { UnreviewedSection } from './UnreviewedSection';

const mutateAsync = vi.fn().mockResolvedValue(undefined);
const tx = (id: string) => ({ id, source: 'sms', kind: 'charge', occurred_at: '2026-12-01T10:00:00Z', amount: 50, amount_egp: 50, currency: 'EGP', description: `Shop ${id.slice(-1)}`, merchant_id: null, account_id: null, category_id: null, is_spend: true, rate_pending: false, spend_amount: 50, hidden: false });
let rows = [tx('a1'), tx('manual:b2')];

vi.mock('./hooks', () => ({
  useUnreviewed: () => ({ data: { rows, total: rows.length }, isPending: false, isError: false }),
  useSetReviewed: () => ({ mutateAsync, isPending: false }),
}));
vi.mock('../reference/hooks', () => ({
  useCategories: () => ({ data: [], isPending: false }), useMerchants: () => ({ data: [], isPending: false }),
}));

describe('UnreviewedSection', () => {
  beforeEach(() => { rows = [tx('a1'), tx('manual:b2')]; mutateAsync.mockClear(); });

  test('renders one Mark reviewed button per row', () => {
    // Arrange / Act
    renderThemed(<UnreviewedSection />);
    // Assert
    expect(screen.getAllByRole('button', { name: /^Mark .* reviewed$/ })).toHaveLength(2);
  });

  test('marking a manual row sends its full id', () => {
    // Arrange
    renderThemed(<UnreviewedSection />);
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Mark Shop 2 reviewed' }));
    // Assert
    expect(mutateAsync).toHaveBeenCalledWith({ id: 'manual:b2', reviewed: true });
  });

  test('renders nothing when there are no unreviewed rows', () => {
    // Arrange
    rows = [];
    // Act
    const { container } = renderThemed(<UnreviewedSection />);
    // Assert
    expect(container).toBeEmptyDOMElement();
  });
});

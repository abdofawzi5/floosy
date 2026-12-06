import { screen } from '@testing-library/react';
import { renderThemed } from '../../components/a.test-utils';
import MerchantsPage from '.';

vi.mock('../../features/merchants/useMerchantsPage', () => ({
  useMerchantsPage: () => ({
    t: (k: string) => k, lang: 'en', loading: false, failed: false, empty: false, shown: [], q: '', setQ: () => undefined,
    sort: 'name', setSort: () => undefined,
  }),
}));

vi.mock('../../features/merchants/MergeDialog', () => ({ MergeDialog: () => null }));
vi.mock('../../features/merchants/MerchantEditDialog', () => ({ MerchantEditDialog: () => null }));

test('the search field has one visible hint: its label, no placeholder', () => {
  // Arrange
  renderThemed(<MerchantsPage params={{}} />);
  // Act
  const box = screen.getByRole('searchbox');
  // Assert
  expect(box).not.toHaveAttribute('placeholder');
});

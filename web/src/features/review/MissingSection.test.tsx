import { fireEvent, render, screen } from '@testing-library/react';
import type { ReviewGroup } from '../../services/reviewMissingData';
import { MissingSection } from './MissingSection';

const row = { id: 'm-bill', merchant_id: 'm-bill', currency: 'EGP', amount: 50, cycle: 'Monthly', next_renewal: null, link: null, differs: false, shared: false };
const groupD = { case: 'D', items: [{ row }] } as unknown as ReviewGroup;

vi.mock('./missingHooks', () => ({
  useMissingGroups: () => ({ data: [groupD], isPending: false, isError: false }), useAmountSuggestions: () => ({ data: [], isPending: false, isError: false }),
  usePatchLink: () => ({ mutateAsync: vi.fn() }), useSaveUsdRate: () => ({ mutateAsync: vi.fn() }), useRelink: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('../merchants/hooks', () => ({ useSetNotSubscription: () => ({ mutateAsync: vi.fn(), isPending: false }) }));
vi.mock('../reference/hooks', () => ({ useMerchants: () => ({ data: [{ id: 'm-bill', display_name: 'Acme Billing' }] }) }));

const askSkip = async () => {
  render(<MissingSection />);
  fireEvent.click(await screen.findByRole('button', { name: 'Ask one by one' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Skip' }));
};

describe('MissingSection: Skip on D', () => {
  test('shows the confirm dialog', async () => {
    // Arrange / Act
    await askSkip();
    // Assert
    expect(await screen.findByRole('dialog', { name: 'Not a subscription?' })).toBeInTheDocument();
  });

  test('Back returns to the question', async () => {
    // Arrange
    await askSkip();
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Back' }));
    // Assert
    expect(await screen.findByRole('dialog', { name: /Is .* a subscription\?/ })).toBeInTheDocument();
  });
});

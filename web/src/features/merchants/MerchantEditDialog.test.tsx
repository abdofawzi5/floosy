// Made-up merchant. The "Can be a subscription" switch (task 433).
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { merchantsStrings } from '../../i18n/merchants';
import { translate } from '../../i18n/useT';
import { updateMerchant } from '../../services/merchantsData';
import type { Merchant } from '../../types/domain';
import { MerchantEditDialog } from './MerchantEditDialog';

vi.mock('../../services/merchantsData', async (orig) => ({ ...(await orig<typeof import('../../services/merchantsData')>()), updateMerchant: vi.fn() }));

const merchant: Merchant = {
  id: 'ACME NET', display_name: null, app_domain: null, category_id: null, category_source: null, logo_data: null,
  tx_count: 3, spent_egp: 300, last_seen: null, not_subscription: false,
};
const t = (k: keyof typeof merchantsStrings.en, v?: Record<string, string | number>) => translate(merchantsStrings, 'en', k, v);
const wrap = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
const open = (m: Merchant) => render(<MerchantEditDialog merchant={m} t={t} onClose={() => undefined} />, { wrapper: wrap });
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save name' }));
const sent = () => vi.mocked(updateMerchant).mock.calls[0]?.[0].patch;

beforeEach(() => vi.mocked(updateMerchant).mockReset().mockResolvedValue());

test('switching "Can be a subscription" off and saving sets the flag', async () => {
  // Arrange
  open(merchant);
  fireEvent.click(screen.getByRole('switch', { name: 'Can be a subscription' }));
  // Act
  save();
  // Assert
  await waitFor(() => expect(sent()).toEqual({ display_name: null, not_subscription: true }));
});

test('switching it back on and saving clears the flag', async () => {
  // Arrange
  open({ ...merchant, not_subscription: true });
  fireEvent.click(screen.getByRole('switch', { name: 'Can be a subscription' }));
  // Act
  save();
  // Assert
  await waitFor(() => expect(sent()).toEqual({ display_name: null, not_subscription: false }));
});

test('a plain rename does not write the flag', async () => {
  // Arrange
  open(merchant);
  // Act
  save();
  // Assert
  await waitFor(() => expect(sent()).toEqual({ display_name: null }));
});

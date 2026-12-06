// Made-up rows. The "Not a subscription" action and its Undo (task 433).
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { setNotSubscription } from '../../services/merchantsData';
import type { RowModel } from '../../services/subRowCalc';
import { useToastStore } from '../../stores/toastStore';
import type { SubDialogApi } from './dialogs';
import { SubscriptionRow } from './SubscriptionRow';

vi.mock('../../services/merchantsData', async (orig) => ({ ...(await orig<typeof import('../../services/merchantsData')>()), setNotSubscription: vi.fn() }));
vi.mock('../reference/hooks', () => ({ useCategories: () => ({ data: [] }) }));

const model: RowModel = {
  id: 'sub-1', mid: 'm-acme', name: 'Acme Net', planName: null, cycle: 'Monthly', categoryId: null, price: 100, currency: 'EGP', aboutEgp: null,
  renew: null, detail: null, chip: null, orphan: false, linked: false, linkLogo: null, merchantLogo: null,
};
const api = { open: () => undefined } as unknown as SubDialogApi;
const wrap = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
const NAME = 'Not a subscription: Acme Net';
const clickHide = () => fireEvent.click(screen.getByRole('button', { name: NAME }));

beforeEach(() => {
  vi.mocked(setNotSubscription).mockReset().mockResolvedValue();
  useToastStore.getState().hide();
});

test('the action marks the merchant not a subscription', async () => {
  // Arrange
  render(<SubscriptionRow model={model} api={api} />, { wrapper: wrap });
  // Act
  clickHide();
  // Assert
  await waitFor(() => expect(vi.mocked(setNotSubscription).mock.lastCall?.[0]).toEqual({ id: 'm-acme', value: true }));
});

test('Undo in the snackbar clears the flag', async () => {
  // Arrange
  render(<SubscriptionRow model={model} api={api} />, { wrapper: wrap });
  clickHide();
  const undo = await vi.waitFor(() => {
    const a = useToastStore.getState().current?.action;
    if (!a) throw new Error('no Undo yet');
    return a;
  });
  // Act
  undo.onClick();
  // Assert
  await waitFor(() => expect(vi.mocked(setNotSubscription).mock.lastCall?.[0]).toEqual({ id: 'm-acme', value: false }));
});

test('a linked row does not offer the action', () => {
  // Arrange / Act
  render(<SubscriptionRow model={{ ...model, linked: true }} api={api} />, { wrapper: wrap });
  // Assert
  expect(screen.queryByRole('button', { name: NAME })).toBeNull();
});

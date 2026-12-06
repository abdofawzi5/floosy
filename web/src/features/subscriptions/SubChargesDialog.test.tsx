import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { createAppTheme } from '../../theme/createAppTheme';
import type { SubRow } from '../../services/subLinksCalc';
import type { Charges } from '../../services/subChargesData';
import type { SubData } from './hooks';
import { SubChargesDialog } from './SubChargesDialog';

const mocks = vi.hoisted(() => ({ fetchCharges: vi.fn() }));
vi.mock('../../services/subChargesData', async (orig) => ({ ...(await orig<typeof import('../../services/subChargesData')>()), fetchCharges: mocks.fetchCharges }));

const row: SubRow = { id: 'm-1', merchant_id: 'm-1', currency: 'EGP', amount: 100, cycle: 'Monthly', next_renewal: null, link: null, differs: false, shared: false };
const data = { ctx: { merchants: [{ id: 'm-1', display_name: 'Acme Video', category_id: null }], meta: new Map(), usdRate: null, today: '2026-01-10' } } as unknown as SubData;
const tx = (id: string, kind: string, amount: number) => ({ id, kind, amount, currency: 'EGP', occurred_at: '2026-01-05T10:00:00Z', merchant_id: 'm-1', hidden: false });
const wrap = ({ children }: { children: ReactNode }) => <ThemeProvider theme={createAppTheme('light', 'ltr')}><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider></ThemeProvider>;
const show = (c: Omit<Partial<Charges>, 'rows'> & { rows: unknown[] }) => {
  mocks.fetchCharges.mockResolvedValue({ count: c.rows.length, ...c });
  render(<SubChargesDialog row={row} data={data} name="Acme Video" onClose={() => undefined} />, { wrapper: wrap });
};

describe('SubChargesDialog', () => {
  test('the total sums the paid charges', async () => {
    // Arrange / Act
    show({ rows: [tx('a', 'charge', 100), tx('b', 'charge', 50)] });
    // Assert
    expect(await screen.findByText(/150/)).toBeInTheDocument();
  });

  test('a declined attempt is not added to the total', async () => {
    // Arrange / Act
    show({ rows: [tx('a', 'charge', 100), tx('b', 'declined', 40)] });
    await screen.findByText('1 charge');
    // Assert
    expect(screen.queryByText(/140/)).not.toBeInTheDocument();
  });

  test('a declined row shows the Declined chip', async () => {
    // Arrange / Act
    show({ rows: [tx('a', 'charge', 100), tx('b', 'declined', 40)] });
    // Assert
    expect(await screen.findByText('Declined')).toBeInTheDocument();
  });

  test('declined rows add the not-counted note', async () => {
    // Arrange / Act
    show({ rows: [tx('b', 'declined', 40)] });
    // Assert
    expect(await screen.findByText('Declined attempts are not counted.')).toBeInTheDocument();
  });

  test('no declined rows means no not-counted note', async () => {
    // Arrange / Act
    show({ rows: [tx('a', 'charge', 100)] });
    await screen.findByText('1 charge');
    // Assert
    expect(screen.queryByText('Declined attempts are not counted.')).not.toBeInTheDocument();
  });

  test('more charges than the limit show the cut-off note', async () => {
    // Arrange / Act
    show({ rows: [tx('a', 'charge', 100)], count: 30 });
    // Assert
    expect(await screen.findByText('Showing the latest 24 of 30.')).toBeInTheDocument();
  });

  test('a cut-off list labels the total as the latest charges only', async () => {
    // Arrange / Act
    show({ rows: [tx('a', 'charge', 100)], count: 30 });
    // Assert
    expect(await screen.findByText('Total of the latest 1')).toBeInTheDocument();
  });

  test('charges on the same day of different years show their years', async () => {
    // Arrange / Act
    show({ rows: [{ ...tx('a', 'charge', 100), occurred_at: '2024-08-18T10:00:00Z' }, { ...tx('b', 'charge', 100), occurred_at: '2023-08-18T10:00:00Z' }] });
    // Assert
    expect(await screen.findByText('18 Aug 2023')).toBeInTheDocument();
  });

  test('a full list is labelled Total paid with no cut-off note', async () => {
    // Arrange / Act
    show({ rows: [tx('a', 'charge', 100)] });
    // Assert
    expect(await screen.findByText('Total paid')).toBeInTheDocument();
  });

  test('no charges shows the empty state', async () => {
    // Arrange / Act
    show({ rows: [] });
    // Assert
    expect(await screen.findByText('No charges yet')).toBeInTheDocument();
  });

  test('a failed read shows the error state', async () => {
    // Arrange
    mocks.fetchCharges.mockRejectedValue(new Error('down'));
    // Act
    render(<SubChargesDialog row={row} data={data} name="Acme Video" onClose={() => undefined} />, { wrapper: wrap });
    // Assert
    expect(await screen.findByText('Could not load the charges')).toBeInTheDocument();
  });
});

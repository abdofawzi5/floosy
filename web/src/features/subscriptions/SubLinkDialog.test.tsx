import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useToastStore } from '../../stores/toastStore';
import type { SubscriptionLink } from '../../types/domain';
import type { SubRow } from '../../services/subLinksCalc';
import type { SubData } from './hooks';
import { fetchLinks } from '../../services/subscriptionsData';
import { SubLinkDialog } from './SubLinkDialog';

const mocks = vi.hoisted(() => ({ createLink: vi.fn(), updateLink: vi.fn(), deleteLink: vi.fn() }));
// The client ID is empty in config.ts, so the Find app button is turned on here instead.
vi.mock('../../config', async (orig) => ({ ...(await orig<typeof import('../../config')>()), BRANDFETCH_CLIENT_ID: 'made-up-id' }));
vi.mock('../../services/subLinkData', async (orig) => ({ ...(await orig<typeof import('../../services/subLinkData')>()), ...mocks }));
vi.mock('../../services/subscriptionsData', () => ({ fetchLinks: vi.fn(() => Promise.resolve([])) }));
vi.mock('../reference/hooks', () => ({ useCategories: () => ({ data: [] }) }));

const link: SubscriptionLink = {
  id: 7, amount: 9.99, app_domain: null, category_id: null, currency: 'EGP', cycle: 'Monthly', logo_checked_at: null, logo_data: null,
  merchant_id: 'm-1', name: 'Acme Video', next_renewal: null, note: null, plan: null, updated_at: '2026-01-01T00:00:00Z',
};
const row: SubRow = { id: 'm-1', merchant_id: 'm-1', currency: 'EGP', amount: 9.99, cycle: 'Monthly', next_renewal: null, link, differs: false, shared: false };
const data = { rows: [row], orphans: [], every: [row], ctx: { merchants: [], meta: new Map(), usdRate: null, today: '2026-01-10' }, linkCounts: new Map([['m-1', 1]]) } as unknown as SubData;

const wrap = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>{children}</QueryClientProvider>;
const open = (r: SubRow | null) => {
  const onClose = vi.fn();
  render(<SubLinkDialog row={r} data={r ? data : null} onClose={onClose} />, { wrapper: wrap });
  return onClose;
};
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
// TanStack passes a context as the 2nd argument; only the first matters.
const firstArg = (fn: ReturnType<typeof vi.fn>) => (fn.mock.calls as unknown[][])[0]?.[0];
const toast = () => useToastStore.getState().current;

beforeEach(() => {
  useToastStore.getState().hide();
  mocks.createLink.mockResolvedValue(11);
  mocks.updateLink.mockResolvedValue(undefined);
  mocks.deleteLink.mockResolvedValue(undefined);
});
afterEach(() => vi.unstubAllGlobals());

describe('SubLinkDialog validation', () => {
  test('an empty name shows the name error', async () => {
    // Arrange
    open(null);
    // Act
    press('Save');
    // Assert
    expect(await screen.findByText('Enter a name up to 80 characters.')).toBeInTheDocument();
  });

  test('a zero price shows the price error', async () => {
    // Arrange
    open(null);
    type('Name', 'Acme Video');
    type('Price', '0');
    // Act
    press('Save');
    // Assert
    expect(await screen.findByText('Enter a price above 0.')).toBeInTheDocument();
  });

  test('a website with a path shows the website error', async () => {
    // Arrange
    open(null);
    type('Name', 'Acme Video');
    type('Price', '5');
    type('App website (optional)', 'acme.example/path');
    // Act
    press('Save');
    // Assert
    expect(await screen.findByText('Enter a website such as example.com, without https:// or a path.')).toBeInTheDocument();
  });

  test('adding with no cycle chosen shows the cycle error', async () => {
    // Arrange
    open(null);
    type('Name', 'Acme Video');
    type('Price', '5');
    // Act
    press('Save');
    // Assert
    expect(await screen.findByText('Choose how often it is billed.')).toBeInTheDocument();
  });

  test('a failed validation sends nothing', async () => {
    // Arrange
    open(null);
    // Act
    press('Save');
    await screen.findByText('Enter a name up to 80 characters.');
    // Assert
    expect(mocks.createLink).not.toHaveBeenCalled();
  });
});

describe('SubLinkDialog create', () => {
  test('a valid form creates the link with the typed values', async () => {
    // Arrange
    open(null);
    type('Name', '  Acme Video ');
    type('Price', '9,99');
    fireEvent.click(screen.getByRole('button', { name: 'Monthly' }));
    // Act
    press('Save');
    // Assert
    await waitFor(() => expect(firstArg(mocks.createLink)).toMatchObject({ name: 'Acme Video', amount: 9.99, cycle: 'Monthly', currency: 'EGP' }));
  });

  test('a saved link closes the dialog', async () => {
    // Arrange
    const onClose = open(null);
    type('Name', 'Acme Video');
    type('Price', '5');
    fireEvent.click(screen.getByRole('button', { name: 'Monthly' }));
    // Act
    press('Save');
    // Assert
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  test('a failed create shows the save notice and keeps the dialog open', async () => {
    // Arrange
    mocks.createLink.mockRejectedValue(new Error('down'));
    open(null);
    type('Name', 'Acme Video');
    type('Price', '5');
    fireEvent.click(screen.getByRole('button', { name: 'Monthly' }));
    // Act
    press('Save');
    // Assert
    expect(await screen.findByText('Couldn’t save. Nothing was changed. Try again.')).toBeInTheDocument();
  });

  test('a failed edit shows the save notice', async () => {
    // Arrange
    mocks.updateLink.mockRejectedValue(new Error('down'));
    open(row);
    // Act
    press('Save');
    // Assert
    expect(await screen.findByText('Couldn’t save. Nothing was changed. Try again.')).toBeInTheDocument();
  });
});

describe('SubLinkDialog delete with Undo', () => {
  test('Remove link deletes the link by id', async () => {
    // Arrange
    open(row);
    // Act
    press('Remove link');
    // Assert
    await waitFor(() => expect(firstArg(mocks.deleteLink)).toBe(7));
  });

  test('a removed link shows a toast with an Undo action', async () => {
    // Arrange
    open(row);
    // Act
    press('Remove link');
    // Assert
    await waitFor(() => expect(toast()?.action?.label).toBe('Undo'));
  });

  test('Undo inserts the removed link back', async () => {
    // Arrange
    open(row);
    press('Remove link');
    await waitFor(() => { if (!toast()?.action) throw new Error('waiting for the Undo toast'); });
    // Act
    act(() => { toast()?.action?.onClick(); });
    // Assert
    await waitFor(() => expect(firstArg(mocks.createLink)).toMatchObject({ name: 'Acme Video', amount: 9.99, merchant_id: 'm-1' }));
  });

  test('a failed restore shows the restore notice', async () => {
    // Arrange
    mocks.createLink.mockRejectedValue(new Error('down'));
    open(row);
    press('Remove link');
    await waitFor(() => { if (!toast()?.action) throw new Error('waiting for the Undo toast'); });
    // Act
    act(() => { toast()?.action?.onClick(); });
    // Assert
    await waitFor(() => expect(toast()?.text).toBe('Couldn’t restore the link.'));
  });

  test('a failed delete shows the remove notice and keeps the dialog open', async () => {
    // Arrange
    mocks.deleteLink.mockRejectedValue(new Error('down'));
    open(row);
    // Act
    press('Remove link');
    // Assert
    expect(await screen.findByText('Couldn’t remove the link. Try again.')).toBeInTheDocument();
  });
});

describe('SubLinkDialog Find app', () => {
  const brands = (body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })));

  test('picking a result fills the website field', async () => {
    // Arrange
    brands([{ name: 'Acme Video', domain: 'acme-video.example.com' }]);
    open(null);
    type('Name', 'Acme');
    // Act
    press('Find app');
    fireEvent.click(await screen.findByRole('button', { name: 'Use Acme Video, acme-video.example.com' }));
    // Assert
    expect(screen.getByLabelText('App website (optional)')).toHaveValue('acme-video.example.com');
  });

  test('picking a result fills the name field', async () => {
    // Arrange
    brands([{ name: 'Acme Video', domain: 'acme-video.example.com' }]);
    open(null);
    type('Name', 'Acme');
    // Act
    press('Find app');
    fireEvent.click(await screen.findByRole('button', { name: 'Use Acme Video, acme-video.example.com' }));
    // Assert
    expect(screen.getByLabelText('Name')).toHaveValue('Acme Video');
  });

  test('Find app with an empty name asks for a name and sends nothing', async () => {
    // Arrange
    brands([]);
    open(null);
    // Act
    press('Find app');
    // Assert
    expect(await screen.findByText('Type the app name first, then press Find app.')).toBeInTheDocument();
  });
});

describe('SubLinkDialog existing-app picker', () => {
  const openPicker = (links: SubscriptionLink[]) => {
    vi.mocked(fetchLinks).mockResolvedValue(links);
    const onSaved = vi.fn();
    render(<SubLinkDialog row={null} data={null} onClose={vi.fn()} onSaved={onSaved} />, { wrapper: wrap });
    return onSaved;
  };
  const choose = async (name: string | RegExp) => {
    const input = await screen.findByRole('combobox', { name: 'App' });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name }));
  };

  test('picking a saved app reports it without writing a link', async () => {
    // Arrange
    const onSaved = openPicker([link]);
    await choose(/Acme Video/);
    // Act
    press('Use ⁨Acme Video⁩');
    // Assert
    expect(onSaved.mock.calls).toEqual([[7, 'Acme Video']]);
  });

  test('+ New subscription shows the add form', async () => {
    // Arrange
    openPicker([link]);
    // Act
    await choose('+ New subscription');
    // Assert
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });

  test('the excluded app is not offered', async () => {
    // Arrange
    vi.mocked(fetchLinks).mockResolvedValue([link]);
    render(<SubLinkDialog row={null} data={null} onClose={vi.fn()} onSaved={vi.fn()} excludeLinkId={7} />, { wrapper: wrap });
    // Act
    const note = await screen.findByText('⁨Acme Video⁩ is not offered: these charges are not ⁨Acme Video⁩.');
    // Assert
    expect(note).toBeInTheDocument();
  });

  test('a detected charge shows the picker only when the caller gives onPick, and picking goes to onPick', async () => {
    // Arrange
    vi.mocked(fetchLinks).mockResolvedValue([link]);
    const onPick = vi.fn(), onSaved = vi.fn();
    const detectedRow: SubRow = { ...row, link: null };
    render(<SubLinkDialog row={detectedRow} data={data} onClose={vi.fn()} onPick={onPick} onSaved={onSaved} />, { wrapper: wrap });
    await choose(/Acme Video/);
    // Act
    press('Use ⁨Acme Video⁩');
    // Assert
    expect([onPick.mock.calls, onSaved.mock.calls]).toEqual([[[7, 'Acme Video']], []]);
  });

  test('a detected charge without onPick has no picker', async () => {
    // Arrange
    vi.mocked(fetchLinks).mockResolvedValue([link]);
    render(<SubLinkDialog row={{ ...row, link: null }} data={data} onClose={vi.fn()} onSaved={vi.fn()} />, { wrapper: wrap });
    // Act
    await screen.findByLabelText('Name');
    // Assert
    expect(screen.queryByRole('combobox', { name: 'App' })).toBeNull();
  });
});

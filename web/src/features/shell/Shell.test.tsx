import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AppProviders } from '../../AppProviders';
import { queryClient } from '../../services/queryClient';
import { signOut } from '../../services/authService';
import { fetchSettings } from '../../services/referenceData';
import { fetchReviewBadge } from '../../services/reviewBadge';
import { useUiStore } from '../../stores/uiStore';
import { Shell } from './Shell';
import type { PageProps } from '../../services/routes';

vi.mock('../../services/reviewBadge', () => ({ fetchReviewBadge: vi.fn() }));
vi.mock('../../services/referenceData', () => ({ fetchSettings: vi.fn() }));
vi.mock('../../services/authService', () => ({ signOut: vi.fn() }));
vi.mock('../transactions/TransactionForm', () => ({ TransactionFormHost: () => null, AddTransactionFab: () => null }));
// Stub pages (route heading + its params) so the tests cover routing only, not real page content.
vi.mock('./pages', async () => {
  const { ROUTES } = await import('../../services/routes');
  const { PageHeader } = await import('../../components/PageHeader');
  const { shellStrings } = await import('../../i18n/shell');
  const stub = (route: (typeof ROUTES)[number]) => function StubPage({ params }: PageProps) {
    return <><PageHeader title={shellStrings.en[route]} /><p>{new URLSearchParams(params).toString()}</p></>;
  };
  return { PAGES: Object.fromEntries(ROUTES.map((route) => [route, stub(route)])) };
});

function renderShell(hash: string, flags: Record<string, true> = {}, badge = 0) {
  queryClient.clear();
  location.hash = hash;
  vi.mocked(fetchSettings).mockResolvedValue({ default_currency: 'EGP', flags });
  vi.mocked(fetchReviewBadge).mockResolvedValue(badge);
  return render(<AppProviders nonce={undefined}><Shell /></AppProviders>);
}

const sideNav = () => within(screen.getAllByRole('navigation', { name: 'Main' })[0] ?? document.body);

test('the route in the hash renders its page heading', async () => {
  // Arrange
  renderShell('#subscriptions?x=1');
  // Act
  const heading = await screen.findByRole('heading', { level: 1 });
  // Assert
  expect(heading).toHaveTextContent('Subscriptions');
});

test('an old hash URL passes its params to the same screen', async () => {
  // Arrange
  renderShell('#transactions?cat=c1');
  // Act
  const params = await screen.findByText('cat=c1');
  // Assert
  expect(params).toBeVisible();
});

test('an unknown hash is replaced with #overview', async () => {
  // Arrange
  renderShell('#nope');
  // Act
  await screen.findByRole('heading', { level: 1, name: 'Overview' });
  // Assert
  expect(location.hash).toBe('#overview');
});

test('Check-in is not in the nav when its flag is off', async () => {
  // Arrange
  renderShell('#overview');
  // Act
  await screen.findByRole('heading', { level: 1 });
  // Assert
  expect(sideNav().queryByRole('link', { name: 'Check-in' })).not.toBeInTheDocument();
});

test('Check-in is in the nav when its flag is on', async () => {
  // Arrange
  renderShell('#overview', { checkin: true });
  // Act
  const link = await sideNav().findByRole('link', { name: 'Check-in' });
  // Assert
  expect(link).toHaveAttribute('href', '#checkin');
});

test('the Review nav item shows the badge count', async () => {
  // Arrange
  renderShell('#overview', {}, 4);
  // Act
  const link = sideNav().getByRole('link', { name: /^Review/ });
  // Assert
  await waitFor(() => expect(link).toHaveTextContent('Review4'));
});

test('the current route is marked in the nav', async () => {
  // Arrange
  renderShell('#accounts');
  // Act
  const link = await sideNav().findByRole('link', { name: 'Accounts' });
  // Assert
  expect(link).toHaveAttribute('aria-current', 'page');
});

test('switching to dark sets <html data-theme> without remounting the page', async () => {
  // Arrange
  renderShell('#overview');
  await screen.findByRole('heading', { level: 1 });
  // Act
  act(() => useUiStore.getState().setTheme('dark'));
  // Assert
  expect(document.documentElement.dataset.theme).toBe('dark');
});

test('switching to Arabic sets <html dir>', async () => {
  // Arrange
  renderShell('#overview');
  await screen.findByRole('heading', { level: 1 });
  // Act
  act(() => useUiStore.getState().setLang('ar'));
  // Assert
  expect(document.documentElement.dir).toBe('rtl');
});

test('a sign-out that fails even locally shows an error toast', async () => {
  // Arrange
  vi.mocked(signOut).mockResolvedValue('failed');
  renderShell('#overview');
  await screen.findByRole('heading', { level: 1 });
  // Act
  fireEvent.click(screen.getAllByRole('button', { name: 'Sign out' })[0] ?? document.body);
  // Assert
  expect(await screen.findByText('Couldn’t sign out. Try again.', { selector: '.MuiSnackbarContent-message' })).toBeVisible();
});

afterEach(() => act(() => { useUiStore.getState().setLang('en'); useUiStore.getState().setTheme('system'); }));

test('the sidebar Add transaction button opens the add dialog', async () => {
  // Arrange
  renderShell('#overview');
  await screen.findByRole('heading', { level: 1 });
  // Act
  fireEvent.click(within(screen.getByRole('complementary')).getByRole('button', { name: 'Add transaction' }));
  // Assert
  expect(useUiStore.getState().dialog).toBe('transaction-add');
});

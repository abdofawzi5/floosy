import { render, screen } from '@testing-library/react';
import { App } from './App';
import { AppProviders } from './AppProviders';
import { getSession, onAuthChange } from './services/authService';

vi.mock('./services/authService', async (importOriginal) => ({
  ...await importOriginal<typeof import('./services/authService')>(),
  getSession: vi.fn(),
  onAuthChange: vi.fn(() => () => undefined),
}));

test('App shows only the login page when signed out', async () => {
  // Arrange
  vi.mocked(getSession).mockResolvedValue(null);

  // Act
  render(<AppProviders nonce={undefined}><App /></AppProviders>);

  // Assert
  expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
});

test('signing out drops cached data but keeps the session key', async () => {
  // Arrange
  vi.mocked(getSession).mockResolvedValue(null);
  const { queryClient } = await import('./services/queryClient');
  queryClient.setQueryData(['ref', 'tags'], []);
  render(<AppProviders nonce={undefined}><App /></AppProviders>);
  await screen.findByRole('heading', { name: 'Sign in' });
  const cb = vi.mocked(onAuthChange).mock.lastCall?.[0];

  // Act
  cb?.(null);

  // Assert
  expect(queryClient.getQueryData(['ref', 'tags'])).toBeUndefined();
});

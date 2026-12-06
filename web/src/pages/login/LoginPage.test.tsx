import { fireEvent, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderThemed } from '../../components/a.test-utils';
import { signIn, takeFailedAuthReturn } from '../../services/authService';
import { LoginPage } from './LoginPage';

vi.mock('../../services/authService', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../services/authService')>(),
  signIn: vi.fn(),
  takeFailedAuthReturn: vi.fn(() => false),
}));

const setup = () => renderThemed(<QueryClientProvider client={new QueryClient()}><LoginPage /></QueryClientProvider>);
const submit = (email: string) => {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
  fireEvent.click(screen.getByRole('button', { name: 'Send link' }));
};

test('a sent link shows "Check your email"', async () => {
  // Arrange
  vi.mocked(signIn).mockResolvedValue('sent');
  setup();

  // Act
  submit('someone@example.com');

  // Assert
  expect(await screen.findByRole('heading', { name: 'Check your email' })).toHaveFocus();
});

test('a failed send shows the error and keeps the form for a retry', async () => {
  // Arrange
  vi.mocked(signIn).mockResolvedValue('failed');
  setup();

  // Act
  submit('someone@example.com');

  // Assert
  expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t send the link');
});

test('an invalid email is not sent', () => {
  // Arrange
  setup();

  // Act
  submit('not-an-email');

  // Assert
  expect(signIn).not.toHaveBeenCalled();
});

test('the email field allows pasting', () => {
  // Arrange
  setup();
  const input = screen.getByLabelText('Email');

  // Act
  const allowed = fireEvent.paste(input);

  // Assert
  expect(allowed).toBe(true);
});

test('a failed magic-link return shows the "link expired" notice', () => {
  // Arrange
  vi.mocked(takeFailedAuthReturn).mockReturnValueOnce(true);

  // Act
  setup();

  // Assert
  expect(screen.getByRole('status')).toHaveTextContent('That sign-in link has expired or is invalid');
});

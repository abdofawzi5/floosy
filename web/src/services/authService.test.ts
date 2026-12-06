import { signInOutcome } from './authService';
import { STORAGE_KEY } from './supabase';

test('signInOutcome reports no error as sent', () => {
  // Arrange
  const error = null;

  // Act
  const result = signInOutcome(error);

  // Assert
  expect(result).toBe('sent');
});

test('signInOutcome reports a 422 as sent so unknown emails stay hidden', () => {
  // Arrange
  const error = { status: 422, code: undefined };

  // Act
  const result = signInOutcome(error);

  // Assert
  expect(result).toBe('sent');
});

test('signInOutcome reports otp_disabled as sent so unknown emails stay hidden', () => {
  // Arrange
  const error = { status: 400, code: 'otp_disabled' };

  // Act
  const result = signInOutcome(error);

  // Assert
  expect(result).toBe('sent');
});

test('signInOutcome reports a rate limit as failed', () => {
  // Arrange
  const error = { status: 429, code: 'over_email_send_rate_limit' };

  // Act
  const result = signInOutcome(error);

  // Assert
  expect(result).toBe('failed');
});

test('STORAGE_KEY matches the key the old app uses by default', () => {
  // Arrange
  const oldAppKey = 'sb-samakrgrdarewmzlondm-auth-token';

  // Act
  const key = STORAGE_KEY;

  // Assert
  expect(key).toBe(oldAppKey);
});

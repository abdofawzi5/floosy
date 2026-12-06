import { isEmail, isFailedAuthReturn, signInOutcome, takeFailedAuthReturn, withoutAuthCode } from './authService';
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

test('withoutAuthCode removes the PKCE code and keeps the hash route', () => {
  // Arrange
  const href = 'https://app.example/next.html?code=abc&sb_flow_id=f1#transactions?cat=1';

  // Act
  const result = withoutAuthCode(href);

  // Assert
  expect(result).toBe('https://app.example/next.html#transactions?cat=1');
});

test('withoutAuthCode returns null when there is no code', () => {
  // Arrange
  const href = 'https://app.example/next.html#overview';

  // Act
  const result = withoutAuthCode(href);

  // Assert
  expect(result).toBeNull();
});

test('isEmail rejects an address without a domain', () => {
  // Arrange
  const value = 'someone@';

  // Act
  const result = isEmail(value);

  // Assert
  expect(result).toBe(false);
});

test('withoutAuthCode removes the error params of a failed link and keeps the hash route', () => {
  // Arrange
  const href = 'https://app.example/next.html?error=access_denied&error_code=otp_expired&error_description=x#overview';

  // Act
  const result = withoutAuthCode(href);

  // Assert
  expect(result).toBe('https://app.example/next.html#overview');
});

test('isFailedAuthReturn spots an expired link', () => {
  // Arrange
  const href = 'https://app.example/next.html?error_code=otp_expired#overview';

  // Act
  const result = isFailedAuthReturn(href);

  // Assert
  expect(result).toBe(true);
});

test('isFailedAuthReturn ignores a normal visit', () => {
  // Arrange
  const href = 'https://app.example/next.html#overview';

  // Act
  const result = isFailedAuthReturn(href);

  // Assert
  expect(result).toBe(false);
});

test('takeFailedAuthReturn is false when the page did not load from a failed link', () => {
  // Arrange / Act
  const result = takeFailedAuthReturn();

  // Assert
  expect(result).toBe(false);
});

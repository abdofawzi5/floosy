import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({
  signInWithOtp: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
}));
vi.mock('./supabase', () => ({ db: { auth } }));

import { getSession, onAuthChange, signIn, signOut } from './authService';

beforeEach(() => vi.resetAllMocks());

describe('signIn', () => {
  it('reports sent when Supabase accepts the email', async () => {
    // Arrange
    auth.signInWithOtp.mockResolvedValue({ error: null });
    // Act
    const result = await signIn('a@example.test');
    // Assert
    expect(result).toBe('sent');
  });

  it('reports sent for a 422 so unknown emails stay hidden', async () => {
    // Arrange
    auth.signInWithOtp.mockResolvedValue({ error: { status: 422, code: 'x' } });
    // Act
    const result = await signIn('a@example.test');
    // Assert
    expect(result).toBe('sent');
  });

  it('reports sent for otp_disabled', async () => {
    // Arrange
    auth.signInWithOtp.mockResolvedValue({ error: { status: 400, code: 'otp_disabled' } });
    // Act
    const result = await signIn('a@example.test');
    // Assert
    expect(result).toBe('sent');
  });

  it('reports failed for a server error', async () => {
    // Arrange
    auth.signInWithOtp.mockResolvedValue({ error: { status: 500, code: 'unexpected_failure' } });
    // Act
    const result = await signIn('a@example.test');
    // Assert
    expect(result).toBe('failed');
  });

  it('reports failed when the call throws', async () => {
    // Arrange
    auth.signInWithOtp.mockRejectedValue(new Error('offline'));
    // Act
    const result = await signIn('a@example.test');
    // Assert
    expect(result).toBe('failed');
  });

  it('never creates a new user', async () => {
    // Arrange
    auth.signInWithOtp.mockResolvedValue({ error: null });
    // Act
    await signIn('a@example.test');
    // Assert
    expect(auth.signInWithOtp).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'a@example.test', options: expect.objectContaining({ shouldCreateUser: false }) }),
    );
  });

  it('sends the magic link back to the site root', async () => {
    // Arrange
    auth.signInWithOtp.mockResolvedValue({ error: null });
    // Act
    await signIn('a@example.test');
    // Assert
    expect(auth.signInWithOtp).toHaveBeenCalledWith(
      expect.objectContaining({ options: expect.objectContaining({ emailRedirectTo: location.origin }) }),
    );
  });
});

describe('signOut', () => {
  it('reports ok on success', async () => {
    // Arrange
    auth.signOut.mockResolvedValue({ error: null });
    // Act
    const result = await signOut();
    // Assert
    expect(result).toBe('ok');
  });

  it('falls back to a local sign-out when the global one fails', async () => {
    // Arrange
    auth.signOut.mockResolvedValueOnce({ error: { status: 500 } }).mockResolvedValueOnce({ error: null });
    // Act
    await signOut();
    // Assert
    expect(auth.signOut).toHaveBeenLastCalledWith({ scope: 'local' });
  });

  it('reports ok when the local fallback clears the device but cannot reach the server', async () => {
    // Arrange
    auth.signOut.mockResolvedValueOnce({ error: { status: 0 } }).mockResolvedValueOnce({ error: { status: 0 } });
    // Act
    const result = await signOut();
    // Assert
    expect(result).toBe('ok');
  });

  it('reports ok when the global call throws and the local fallback works', async () => {
    // Arrange
    auth.signOut.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ error: null });
    // Act
    const result = await signOut();
    // Assert
    expect(result).toBe('ok');
  });

  it('reports failed when even the local sign-out throws', async () => {
    // Arrange
    auth.signOut.mockRejectedValue(new Error('storage'));
    // Act
    const result = await signOut();
    // Assert
    expect(result).toBe('failed');
  });
});

describe('getSession', () => {
  it('returns the stored session', async () => {
    // Arrange
    const session = { access_token: 't' };
    auth.getSession.mockResolvedValue({ data: { session } });
    // Act
    const result = await getSession();
    // Assert
    expect(result).toBe(session);
  });

  it('returns null when signed out', async () => {
    // Arrange
    auth.getSession.mockResolvedValue({ data: { session: null } });
    // Act
    const result = await getSession();
    // Assert
    expect(result).toBeNull();
  });

  it('returns null when the call throws', async () => {
    // Arrange
    auth.getSession.mockRejectedValue(new Error('offline'));
    // Act
    const result = await getSession();
    // Assert
    expect(result).toBeNull();
  });
});

describe('onAuthChange', () => {
  it('passes the session of each auth event to the callback', () => {
    // Arrange
    const cb = vi.fn();
    const session = { access_token: 't' };
    auth.onAuthStateChange.mockImplementation((handler: (e: string, s: unknown) => void) => {
      handler('SIGNED_IN', session);
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
    // Act
    onAuthChange(cb);
    // Assert
    expect(cb).toHaveBeenCalledWith(session);
  });

  it('returns a function that unsubscribes', () => {
    // Arrange
    const unsubscribe = vi.fn();
    auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe } } });
    // Act
    onAuthChange(vi.fn())();
    // Assert
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});

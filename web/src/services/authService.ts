import { db } from './supabase';
import type { AuthError, Session } from './supabase';

export type SignInResult = 'sent' | 'failed';
export type SignOutResult = 'ok' | 'failed';

// Signed-out users never learn which emails exist: a refused sign-up (422 otp_disabled) looks like success.
export const signInOutcome = (error: Pick<AuthError, 'status' | 'code'> | null): SignInResult =>
  !error || error.status === 422 || error.code === 'otp_disabled' ? 'sent' : 'failed';

export async function signIn(email: string): Promise<SignInResult> {
  try {
    const { error } = await db.auth.signInWithOtp({
      email,
      // The site root, as the old dashboard sent: it is the URL in Supabase's allowed redirect list.
      options: { shouldCreateUser: false, emailRedirectTo: location.origin },
    });
    return signInOutcome(error);
  } catch {
    return 'failed';
  }
}

// Global sign-out keeps the local session when the server is unreachable (offline, 5xx); then sign out this device only.
export async function signOut(): Promise<SignOutResult> {
  try {
    const { error } = await db.auth.signOut();
    if (!error) return 'ok';
  } catch { /* fall back to local */ }
  try {
    // Local scope clears storage and fires SIGNED_OUT before its best-effort revoke, so a returned error still means signed out.
    await db.auth.signOut({ scope: 'local' });
    return 'ok';
  } catch {
    return 'failed';
  }
}

export async function getSession(): Promise<Session | null> {
  try {
    const { data } = await db.auth.getSession();
    return data.session;
  } catch {
    return null;
  }
}

// cb(session) runs once at start (INITIAL_SESSION) and on every sign-in, sign-out and token refresh. Returns unsubscribe.
export function onAuthChange(cb: (session: Session | null) => void): () => void {
  const { data } = db.auth.onAuthStateChange((_event, session) => cb(session));
  return () => data.subscription.unsubscribe();
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (value: string): boolean => EMAIL.test(value);

const AUTH_PARAMS = ['code', 'sb_flow_id', 'error', 'error_code', 'error_description'];

// supabase-js strips ?code= only when the exchange succeeds; a reused or expired link leaves it (or ?error=) behind.
// Returns the URL without the magic-link params (hash route kept), or null when there is nothing to remove.
export function withoutAuthCode(href: string): string | null {
  const url = new URL(href);
  if (!AUTH_PARAMS.some((p) => url.searchParams.has(p))) return null;
  AUTH_PARAMS.forEach((p) => url.searchParams.delete(p));
  return url.toString();
}

/** True when the URL is a failed magic-link return (expired, reused or invalid link). */
export const isFailedAuthReturn = (href: string): boolean => {
  const { searchParams } = new URL(href);
  return searchParams.has('error') || searchParams.has('error_code');
};

// Read once at load, before useSession strips the params; the login page takes it so the notice shows only once.
let failedReturn = isFailedAuthReturn(location.href);
export function takeFailedAuthReturn(): boolean {
  const failed = failedReturn;
  failedReturn = false;
  return failed;
}

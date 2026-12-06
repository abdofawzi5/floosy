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
      options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname },
    });
    return signInOutcome(error);
  } catch {
    return 'failed';
  }
}

export async function signOut(): Promise<SignOutResult> {
  try {
    const { error } = await db.auth.signOut();
    return error ? 'failed' : 'ok';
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

// supabase-js strips ?code= only when the exchange succeeds; a reused or expired link leaves it behind.
// Returns the URL without the PKCE params (hash route kept), or null when there is nothing to remove.
export function withoutAuthCode(href: string): string | null {
  const url = new URL(href);
  if (!url.searchParams.has('code') && !url.searchParams.has('sb_flow_id')) return null;
  url.searchParams.delete('code');
  url.searchParams.delete('sb_flow_id');
  return url.toString();
}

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

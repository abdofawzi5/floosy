import { createClient } from './vendor/supabase.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

// pkce: the emailed link returns ?code=..., so the auth redirect never touches the #hash router.
export const db = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: 'pkce' } });

export const signIn = email =>
  db.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.origin } });
export const signOut = () => db.auth.signOut();
// cb(session) runs once at start (INITIAL_SESSION) and on every sign-in, sign-out and token refresh.
export const onAuth = cb => db.auth.onAuthStateChange((_event, session) => cb(session));

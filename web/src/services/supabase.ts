import { createClient } from '@supabase/supabase-js';
import type { AuthError, Session } from '@supabase/supabase-js';
import type { Database } from '../types/database';
import { SUPABASE_URL, SUPABASE_KEY } from '../config';

export type { AuthError, Session };

// The key supabase-js derives by default, pinned so the old app and this one share one sign-in.
export const STORAGE_KEY = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;

// pkce: the emailed link returns ?code=..., so the auth redirect never touches the #hash router.
export const db = createClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
  auth: { flowType: 'pkce', storageKey: STORAGE_KEY },
});

import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { getSession, onAuthChange, withoutAuthCode } from '../../services/authService';

const AUTH = queryKeys.auth.all[0];

/**
 * The signed-in session: undefined while Supabase starts (and exchanges a ?code= return), then a session or null.
 * Signing out (here or in another tab) drops every cached query except the session itself.
 */
export function useSession() {
  const client = useQueryClient();
  useEffect(() => onAuthChange((session) => {
    if (!session) client.removeQueries({ predicate: (q) => q.queryKey[0] !== AUTH });
    client.setQueryData(queryKeys.auth.session(), session);
    // supabase-js has finished its one ?code= exchange before the first callback; drop any code it left.
    const clean = withoutAuthCode(location.href);
    if (clean) history.replaceState(history.state, '', clean);
  }), [client]);
  return useQuery({ queryKey: queryKeys.auth.session(), queryFn: getSession, staleTime: Infinity }).data;
}

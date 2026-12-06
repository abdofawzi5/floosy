import { useCallback, useRef, useState } from 'react';
import { BRANDFETCH_CLIENT_ID } from '../../config';
import { findBrands, searchQuery, type Brand, type BrandSearchError } from '../../services/brandSearch';

export type FindState =
  | { status: 'idle' }
  | { status: 'busy'; q: string }
  | { status: 'results'; q: string; results: Brand[] }
  | { status: 'error'; q: string; error: Exclude<BrandSearchError, 'off'> };

/** Find app: only `find()` sends anything (the typed name, digit tokens stripped). A stale answer is dropped. `enabled` is false when the client ID is empty. */
export function useFindApp(clientId: string = BRANDFETCH_CLIENT_ID) {
  const [state, setState] = useState<FindState>({ status: 'idle' });
  const run = useRef(0);
  const close = useCallback(() => { run.current += 1; setState({ status: 'idle' }); }, []);
  /** Returns false when there is nothing to search for. */
  const find = useCallback((name: string): boolean => {
    const q = searchQuery(name);
    if (!q) return false;
    const me = ++run.current;
    setState({ status: 'busy', q });
    void findBrands(name, clientId).then((res) => {
      if (me !== run.current) return;
      if ('results' in res) setState({ status: 'results', q, results: res.results.slice(0, 6) });
      else setState({ status: 'error', q, error: res.error === 'off' ? 'network' : res.error });
    });
    return true;
  }, [clientId]);
  return { enabled: clientId !== '', state, find, close };
}

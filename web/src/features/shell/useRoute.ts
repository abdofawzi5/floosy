import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { parseHash } from '../../services/routes';

const subscribe = (onChange: () => void) => {
  addEventListener('hashchange', onChange);
  return () => removeEventListener('hashchange', onChange);
};

/** Current hash route. An unknown hash (or #login once signed in) is replaced with #overview, as in the old app. */
export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  const route = useMemo(() => parseHash(hash), [hash]);
  useEffect(() => {
    if (!route.known) history.replaceState(history.state, '', `#${route.name}`);
  }, [route]);
  return route;
}

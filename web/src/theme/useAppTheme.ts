import { useEffect, useMemo, useState } from 'react';
import { useUiStore } from '../stores/uiStore';
import { directionOf, resolveMode } from '../services/uiPrefs';
import { createAppTheme, type AppTheme, type Direction } from './createAppTheme';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** Theme and direction from the UI store; 'system' follows the OS live. */
export function useAppTheme(): { theme: AppTheme; direction: Direction } {
  const lang = useUiStore((s) => s.lang);
  const choice = useUiStore((s) => s.theme);
  const [systemDark, setSystemDark] = useState(() => matchMedia(DARK_QUERY).matches);
  useEffect(() => {
    const mq = matchMedia(DARK_QUERY);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const direction = directionOf(lang);
  const mode = resolveMode(choice, systemDark);
  // MUI's colorSchemeSelector is [data-theme="%s"]; the store, not MUI, owns <html data-theme>.
  useEffect(() => { document.documentElement.dataset.theme = mode; }, [mode]);
  const theme = useMemo(() => createAppTheme(mode, direction), [mode, direction]);
  return { theme, direction };
}

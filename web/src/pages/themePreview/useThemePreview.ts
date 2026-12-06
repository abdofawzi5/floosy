import { useEffect, useMemo } from 'react';
import { createStyleCache } from '../../services/styleCache';
import { createAppTheme } from '../../theme';

interface Options {
  dark: boolean;
  arabic: boolean;
  nonce: string | undefined;
}

/** Theme + Emotion cache for the chosen mode and language, and the `<html data-theme lang dir>` they need. */
export function useThemePreview({ dark, arabic, nonce }: Options) {
  const direction = arabic ? 'rtl' : 'ltr';
  const theme = useMemo(() => createAppTheme(dark ? 'dark' : 'light', direction), [dark, direction]);
  const cache = useMemo(() => createStyleCache(nonce, direction), [nonce, direction]);
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = dark ? 'dark' : 'light';
    html.lang = arabic ? 'ar' : 'en';
    html.dir = direction;
  }, [dark, arabic, direction]);
  return { theme, cache };
}

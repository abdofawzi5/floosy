import { useEffect, useMemo, useState } from 'react';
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

/** State of the component demos: which dialog is open and the value of each control. */
export function useComponentDemos() {
  const [dialog, setDialog] = useState<'app' | 'confirm' | 'icon' | null>(null);
  const [value, setValue] = useState({
    notify: false, rating: null as boolean | null, seg: 'week', tab: 'summary', combo: null as string | null,
    multi: [] as string[], tags: new Set<string>(['a']), month: '2025-03', from: '2025-03-01', to: '2025-03-15',
    color: { color: 0, hex: null as string | null }, icon: 'tag',
  });
  const set = <K extends keyof typeof value>(key: K) => (next: (typeof value)[K]) => setValue((v) => ({ ...v, [key]: next }));
  return { dialog, setDialog, value, set };
}

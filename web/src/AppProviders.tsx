import { useMemo, type ReactNode } from 'react';
import { CacheProvider } from '@emotion/react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './services/queryClient';
import { createStyleCache } from './services/styleCache';
import { useAppTheme } from './theme/useAppTheme';

interface Props {
  nonce: string | undefined;
  children: ReactNode;
}

/** Query client, theme for the current mode and language, the nonce-stamped (RTL when Arabic) style cache, CssBaseline. */
export function AppProviders({ nonce, children }: Props) {
  const { theme, direction } = useAppTheme();
  const cache = useMemo(() => createStyleCache(nonce, direction), [nonce, direction]);
  return (
    <QueryClientProvider client={queryClient}>
      <CacheProvider value={cache}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          {children}
        </ThemeProvider>
      </CacheProvider>
    </QueryClientProvider>
  );
}

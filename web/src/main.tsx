import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CacheProvider } from '@emotion/react';
import CssBaseline from '@mui/material/CssBaseline';
import { App } from './App';
import { createStyleCache, readNonce } from './services/styleCache';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('next.html has no #root element');

// The cache puts MUI styles in the `mui` layer declared in index.css, between Tailwind's base and utilities,
// and stamps every <style> tag with the CSP nonce from web/middleware.ts.
const styleCache = createStyleCache(readNonce(document));

createRoot(root).render(
  <StrictMode>
    <CacheProvider value={styleCache}>
      <CssBaseline />
      <App />
    </CacheProvider>
  </StrictMode>,
);

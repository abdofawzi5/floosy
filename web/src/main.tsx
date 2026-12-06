import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CacheProvider } from '@emotion/react';
import CssBaseline from '@mui/material/CssBaseline';
import { App } from './App';
import { createStyleCache, readNonce } from './services/styleCache';
import { ThemePreview } from './pages/themePreview/ThemePreview';
import '../tokens.css';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('next.html has no #root element');

// The cache puts MUI styles in the `mui` layer declared in index.css, between Tailwind's base and utilities,
// and stamps every <style> tag with the CSP nonce from web/middleware.ts.
const nonce = readNonce(document);
const styleCache = createStyleCache(nonce);

// Dev-only: #theme-preview shows the themed controls for the owner. Dead code in the production build.
const preview = import.meta.env.DEV && location.hash === '#theme-preview';

createRoot(root).render(
  <StrictMode>
    {preview ? <ThemePreview nonce={nonce} /> : (
      <CacheProvider value={styleCache}>
        <CssBaseline />
        <App />
      </CacheProvider>
    )}
  </StrictMode>,
);

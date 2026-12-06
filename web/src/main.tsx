import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AppProviders } from './AppProviders';
import { readNonce } from './services/styleCache';
import { ThemePreview } from './pages/themePreview/ThemePreview';
import '../tokens.css';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element');

// AppProviders builds the style cache: MUI styles go in the `mui` layer declared in index.css, and every
// <style> tag carries the CSP nonce from web/middleware.ts.
const nonce = readNonce(document);

// Dev-only: #theme-preview shows the themed controls for the owner. Dead code in the production build.
const preview = import.meta.env.DEV && location.hash === '#theme-preview';

createRoot(root).render(
  <StrictMode>
    {preview ? <ThemePreview nonce={nonce} /> : (
      <AppProviders nonce={nonce}>
        <App />
      </AppProviders>
    )}
  </StrictMode>,
);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StyledEngineProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { App } from './App';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('next.html has no #root element');

// enableCssLayer puts MUI styles in the `mui` layer declared in index.css, between Tailwind's base and utilities.
createRoot(root).render(
  <StrictMode>
    <StyledEngineProvider enableCssLayer>
      <CssBaseline />
      <App />
    </StyledEngineProvider>
  </StrictMode>,
);

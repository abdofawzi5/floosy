import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { createAppTheme } from '../theme/createAppTheme';

/** Render inside the app theme; `rtl` flips the theme direction (and the document, for MUI popups). */
export function renderThemed(ui: ReactElement, direction: 'ltr' | 'rtl' = 'ltr') {
  document.documentElement.dir = direction;
  return render(<ThemeProvider theme={createAppTheme('light', direction)}>{ui}</ThemeProvider>);
}

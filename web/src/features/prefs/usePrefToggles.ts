import { useTheme } from '@mui/material/styles';
import { useUiStore } from '../../stores/uiStore';

/** Language and light/dark switches. The theme button flips the mode the owner sees now ('system' included). */
export function usePrefToggles() {
  const lang = useUiStore((s) => s.lang);
  const setLang = useUiStore((s) => s.setLang);
  const setTheme = useUiStore((s) => s.setTheme);
  const dark = useTheme().palette.mode === 'dark';
  return {
    dark,
    toggleLang: () => setLang(lang === 'en' ? 'ar' : 'en'),
    toggleTheme: () => setTheme(dark ? 'light' : 'dark'),
  };
}

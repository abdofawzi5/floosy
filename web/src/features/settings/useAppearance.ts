import { useTheme } from '@mui/material/styles';
import { useUiStore } from '../../stores/uiStore';

/** Language and the light/dark mode the owner sees now ('system' resolves to what is on screen). */
export function useAppearance() {
  const lang = useUiStore((s) => s.lang);
  const setLang = useUiStore((s) => s.setLang);
  const setTheme = useUiStore((s) => s.setTheme);
  const mode = useTheme().palette.mode;
  return { lang, setLang, mode, setTheme };
}

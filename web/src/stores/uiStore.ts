import { create } from 'zustand';
import {
  currentMonth, readLang, readTheme, saveLang, saveTheme, type Lang, type ThemeChoice,
} from '../services/uiPrefs';

/** UI state only. Server data lives in TanStack Query. `dialog` is the id of the open dialog, null when none. */
export interface UiState {
  lang: Lang;
  theme: ThemeChoice;
  month: string;
  dialog: string | null;
  setLang: (lang: Lang) => void;
  setTheme: (theme: ThemeChoice) => void;
  setMonth: (month: string) => void;
  openDialog: (id: string) => void;
  closeDialog: () => void;
}

export const useUiStore = create<UiState>()((set) => ({
  lang: readLang(localStorage),
  theme: readTheme(localStorage),
  month: currentMonth(new Date()),
  dialog: null,
  setLang: (lang) => { saveLang(localStorage, lang); set({ lang }); },
  setTheme: (theme) => { saveTheme(localStorage, theme); set({ theme }); },
  setMonth: (month) => set({ month }),
  openDialog: (id) => set({ dialog: id }),
  closeDialog: () => set({ dialog: null }),
}));

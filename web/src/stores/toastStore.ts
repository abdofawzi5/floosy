import { create } from 'zustand';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastMessage {
  id: number;
  text: string;
  action?: ToastAction;
}

interface ToastState {
  current: ToastMessage | null;
  show: (text: string, action?: ToastAction) => void;
  hide: () => void;
}

let nextId = 0;

/** UI state only: the one toast on screen. A new toast replaces the old one. */
export const useToastStore = create<ToastState>((set) => ({
  current: null,
  show: (text, action) => set({ current: { id: ++nextId, text, action } }),
  hide: () => set({ current: null }),
}));

// Which cards of a week were answered, kept on this device (best effort: private mode just loses the resume point).
import type { CardStatus } from './checkinCalc';

export type Progress = Record<string, CardStatus>;
const keyOf = (weekStart: string): string => `floosy.checkin.${weekStart}`;
const isStatus = (v: unknown): v is CardStatus => v === 'ok' || v === 'chg' || v === 'skp';

export function loadProgress(store: Pick<Storage, 'getItem'>, weekStart: string): Progress {
  try {
    const raw: unknown = JSON.parse(store.getItem(keyOf(weekStart)) ?? 'null');
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter((e): e is [string, CardStatus] => isStatus(e[1])));
  } catch {
    return {};
  }
}

export function saveProgress(store: Pick<Storage, 'setItem'>, weekStart: string, progress: Progress): void {
  try { store.setItem(keyOf(weekStart), JSON.stringify(progress)); } catch { /* resume is best effort */ }
}

export function clearProgress(store: Pick<Storage, 'removeItem'>, weekStart: string): void {
  try { store.removeItem(keyOf(weekStart)); } catch { /* resume is best effort */ }
}

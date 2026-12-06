import { useCallback, useState, type ReactNode } from 'react';

// What a row asks for. Only ids: the dialog (task 397) reads its data through the hooks.
export type SubDialog =
  | { kind: 'link'; rowId: string | null } // null = "Add subscription"
  | { kind: 'charges'; rowId: string }
  | { kind: 'merchant'; merchantId: string };

export type SubDialogApi = { open: (d: SubDialog) => void };

/** UI state of the open dialog (not server data). */
export function useSubDialogs(): { api: SubDialogApi; current: SubDialog | null; close: () => void } {
  const [current, setCurrent] = useState<SubDialog | null>(null);
  const open = useCallback((d: SubDialog) => setCurrent(d), []);
  const close = useCallback(() => setCurrent(null), []);
  return { api: { open }, current, close };
}

/** Slot that task 397 fills with the link, charges and merchant dialogs. Renders nothing until then. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- props are the contract 397 implements
export function SubDialogSlots(_props: { current: SubDialog | null; onClose: () => void }): ReactNode {
  return null;
}

import { useEffect, useId, useSyncExternalStore, type ReactNode } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import SvgIcon from '@mui/material/SvgIcon';

export interface DialogAction {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export interface AppDialogProps {
  open: boolean;
  title: string;
  closeLabel: string;
  cancelLabel: string;
  onClose: () => void;
  /** The one primary action. `danger` paints it as destructive. */
  primary: DialogAction & { danger?: boolean };
  /** Optional text action at the start of the footer (e.g. Delete). */
  /** `danger: false` paints it as a plain action (e.g. Edit); default is destructive. */
  lead?: DialogAction & { danger?: boolean };
  /** Read-only dialogs: the primary button (Close) is the only footer button. */
  hideCancel?: boolean;
  children: ReactNode;
}

// The id of the one open dialog: a dialog never opens on top of another one.
let frontId: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const emit = () => listeners.forEach((fn) => fn());

function useIsFrontDialog(open: boolean, id: string): boolean {
  useEffect(() => {
    if (!open || frontId !== null) return undefined;
    frontId = id;
    emit();
    return () => { frontId = null; emit(); };
  }, [open, id]);
  return useSyncExternalStore(subscribe, () => frontId === id);
}

/** Head (title + close), body, footer (optional lead, Cancel, one primary). Centred on desktop, bottom sheet under 900px (theme). */
export function AppDialog({ open, title, closeLabel, cancelLabel, onClose, primary, lead, hideCancel = false, children }: AppDialogProps) {
  const id = useId();
  const front = useIsFrontDialog(open, id);
  const titleId = `${id}-title`;
  return (
    <Dialog
      open={open && front}
      onClose={onClose}
      aria-labelledby={titleId}
      fullWidth
      slotProps={{ paper: { sx: { maxWidth: { md: 'min(520px, calc(100% - 32px))' } } } }}
    >
      <DialogTitle id={titleId} className="flex items-center justify-between gap-2 border-b border-solid" sx={{ borderColor: 'divider', position: 'sticky', top: 0, bgcolor: 'background.paper', zIndex: 1 }}>
        <span>{title}</span>
        <IconButton aria-label={closeLabel} onClick={onClose} edge="end">
          <SvgIcon aria-hidden><path d="M18.3 5.7a1 1 0 0 0-1.4 0L12 10.6 7.1 5.7a1 1 0 0 0-1.4 1.4l4.9 4.9-4.9 4.9a1 1 0 1 0 1.4 1.4l4.9-4.9 4.9 4.9a1 1 0 0 0 1.4-1.4L13.4 12l4.9-4.9a1 1 0 0 0 0-1.4z" /></SvgIcon>
        </IconButton>
      </DialogTitle>
      <DialogContent className="py-4">{children}</DialogContent>
      <DialogActions className="gap-2 p-4 border-t border-solid [&>button]:flex-auto" sx={{ borderColor: 'divider' }}>
        {lead && <Button color={lead.danger === false ? 'primary' : 'error'} onClick={lead.onClick} disabled={lead.disabled} sx={{ marginInlineEnd: 'auto', flex: '0 0 auto' }}>{lead.label}</Button>}
        {!hideCancel && <Button variant="outlined" onClick={onClose}>{cancelLabel}</Button>}
        <Button variant="contained" color={primary.danger ? 'error' : 'primary'} onClick={primary.onClick} disabled={primary.disabled}>{primary.label}</Button>
      </DialogActions>
    </Dialog>
  );
}

import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { AppDialog } from './AppDialog';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  /** Label of the confirming action, e.g. "Delete rule". */
  confirmLabel: string;
  /** Label of the backing-out action, e.g. "Keep rule". */
  cancelLabel: string;
  closeLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  /** Destructive confirm (default true). */
  danger?: boolean;
  /** Extra detail under the body (e.g. the amount being deleted). */
  detail?: ReactNode;
}

export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, closeLabel, onConfirm, onCancel, busy = false, danger = true, detail }: ConfirmDialogProps) {
  return (
    <AppDialog
      open={open}
      title={title}
      closeLabel={closeLabel}
      cancelLabel={cancelLabel}
      onClose={onCancel}
      primary={{ label: confirmLabel, onClick: onConfirm, disabled: busy, danger }}
    >
      <Typography>{body}</Typography>
      {detail}
    </AppDialog>
  );
}

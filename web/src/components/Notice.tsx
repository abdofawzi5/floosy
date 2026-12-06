import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import type { ReactNode } from 'react';

export type NoticeKind = 'info' | 'warn' | 'err';

const SEVERITY = { info: 'info', warn: 'warning', err: 'error' } as const;

interface NoticeProps {
  kind?: NoticeKind;
  title?: string;
  body: string;
  /** Buttons shown under the text. */
  actions?: ReactNode;
}

/** The one banner. Errors are announced at once (role=alert); info and warn politely (role=status). */
export function Notice({ kind = 'info', title, body, actions }: NoticeProps) {
  return (
    <Alert severity={SEVERITY[kind]} variant="outlined" role={kind === 'err' ? 'alert' : 'status'}>
      {title && <AlertTitle>{title}</AlertTitle>}
      {body}
      {actions && <div className="mt-2 flex flex-wrap gap-2">{actions}</div>}
    </Alert>
  );
}

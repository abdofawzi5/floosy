import type { ReactNode } from 'react';
import Typography from '@mui/material/Typography';

interface Props {
  title: string;
  /** The month picker node. */
  month?: ReactNode;
  /** Ready-made text, e.g. "Updated 3 Dec". */
  updated?: string;
  actions?: ReactNode;
}

/** The page's one h1, with month picker, freshness cue and actions. */
export function PageHeader({ title, month, updated, actions }: Props) {
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <Typography variant="h1" component="h1">
        {title}
      </Typography>
      {(month || actions) && (
        <div className="flex flex-wrap items-center gap-2">
          {month}
          {actions}
        </div>
      )}
      {updated && (
        <Typography variant="body2" color="text.secondary" className="w-full">
          {updated}
        </Typography>
      )}
    </header>
  );
}

import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

interface StateEmptyProps {
  title: string;
  body?: string;
  icon?: ReactNode;
  /** The one action, e.g. a Button. */
  action?: ReactNode;
}

export function StateEmpty({ title, body, icon, action }: StateEmptyProps) {
  return (
    <div className="flex flex-col items-center gap-2 p-6 text-center">
      {icon}
      <Typography variant="h2" component="h2">{title}</Typography>
      {body && <Typography color="text.secondary">{body}</Typography>}
      {action}
    </div>
  );
}

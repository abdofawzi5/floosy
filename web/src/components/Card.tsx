import type { ReactNode } from 'react';
import MuiCard from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { useId } from 'react';

interface Props {
  title?: string;
  /** Node on the heading line (a link or button). */
  action?: ReactNode;
  children?: ReactNode;
}

/** The one card: 1px border, no shadow (from the theme). Heading is an h2. */
export function Card({ title, action, children }: Props) {
  const id = useId();
  return (
    <MuiCard component="section" aria-labelledby={title ? id : undefined}>
      <CardContent>
        {(title || action) && (
          <div className="mb-3 flex items-center justify-between gap-2">
            {title && (
              <Typography id={id} variant="h6" component="h2">
                {title}
              </Typography>
            )}
            {action}
          </div>
        )}
        {children}
      </CardContent>
    </MuiCard>
  );
}

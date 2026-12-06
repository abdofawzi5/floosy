import { useId, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export type GroupBlockProps = {
  lead?: ReactNode;
  title: string;
  meta?: string;
  /** Total amounts (Money nodes). */
  totals?: ReactNode;
  /** Plain-text name for the totals, read by assistive tech. */
  totalLabel?: string;
  per?: string;
  /** The rows (ListRow / TxRow); they hold every action. */
  children?: ReactNode;
};

/** A block of rows under a header (lead, h3 title, meta, totals). Not interactive itself. */
export function GroupBlock({ lead, title, meta, totals, totalLabel, per, children }: GroupBlockProps) {
  const id = useId();
  return (
    <Box component="section" role="group" aria-labelledby={id} aria-describedby={meta ? `${id}-s` : undefined}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minHeight: 56 }}>
        {lead}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id={id} variant="subtitle1" component="h3">{title}</Typography>
          {meta && <Typography id={`${id}-s`} variant="body2" color="text.secondary">{meta}</Typography>}
        </Box>
        <Box role="group" aria-label={totalLabel} sx={{ textAlign: 'end', fontWeight: 600 }}>
          {totals}
          {per && <Typography variant="caption" color="text.secondary" component="div">{per}</Typography>}
        </Box>
      </Box>
      <Box sx={{ paddingInlineStart: (t) => t.spacing(2) }}>{children}</Box>
    </Box>
  );
}

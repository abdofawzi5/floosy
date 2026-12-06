import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';

export type ListRowProps = {
  lead?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  /** A chip (or chips) under the text. */
  chip?: ReactNode;
  end?: ReactNode;
  /** An extra control after `end` (e.g. receipt button). Kept outside the clickable row so buttons never nest. */
  action?: ReactNode;
  /** The one accessible name (include the amount). Required for a clickable row. */
  label?: string;
  /** Makes the row a real button. */
  onClick?: () => void;
};

const sx = {
  display: 'flex',
  alignItems: 'center',
  flexWrap: { xs: 'wrap', sm: 'nowrap' },
  gap: 1.5,
  width: '100%',
  minHeight: 56,
  py: 1,
  px: 0.5,
  textAlign: 'start',
  borderRadius: 1,
  '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
} as const;

/** The one list row: lead, title, meta, chip, end. A button when `onClick` is given. Below `sm` the amount and action stack under the text. */
export function ListRow({ lead, title, meta, chip, end, action, label, onClick }: ListRowProps) {
  const body = (
    <>
      {lead}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.25, alignItems: 'flex-start' }}>
        <Box sx={{ width: '100%', fontWeight: 600 }}>{title}</Box>
        {meta && <Box sx={{ width: '100%', color: 'text.secondary', typography: 'body2' }}>{meta}</Box>}
        {chip}
      </Box>
      {end && <Box sx={{ flex: { xs: '1 1 100%', sm: 'none' }, textAlign: { xs: 'start', sm: 'end' } }}>{end}</Box>}
    </>
  );
  const row = onClick ? (
    <ButtonBase onClick={onClick} aria-label={label} sx={sx}>
      {body}
    </ButtonBase>
  ) : (
    <Box role={label ? 'group' : undefined} aria-label={label} sx={sx}>
      {body}
    </Box>
  );
  return action ? (
    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
      <Box sx={{ flex: { xs: '1 1 100%', sm: 1 }, minWidth: 0 }}>{row}</Box>
      {action}
    </Box>
  ) : row;
}

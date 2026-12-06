import MuiChip from '@mui/material/Chip';
import SvgIcon, { type SvgIconProps } from '@mui/material/SvgIcon';
import type { Theme } from '@mui/material/styles';
import { textOnFill } from '../services/avatarCalc';
import type { ReactElement, ReactNode } from 'react';

export type ChipTone = 'success' | 'warning' | 'error' | 'info';

export type ChipProps = {
  label: ReactNode;
  icon?: ReactElement;
  /** Colours only the icon; the fill stays neutral (ui-ux-standards §6). */
  tone?: ChipTone;
  /** Adds a remove control; `removeLabel` names it for assistive tech. */
  onRemove?: () => void;
  removeLabel?: string;
  onClick?: () => void;
  selected?: boolean;
  /** Reported as aria-pressed when the chip toggles. */
  pressed?: boolean;
  /** Fills the chip with this CSS colour; text colour is picked for contrast. */
  color?: string;
  title?: string;
  className?: string;
};

// MUI injects onClick/className into deleteIcon; they must reach the root or remove never fires.
const CloseGlyph = ({ label, ...injected }: { label?: string } & SvgIconProps) => (
  <SvgIcon fontSize="small" titleAccess={label} {...injected}>
    <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
  </SvgIcon>
);

const fill = (color: string) => {
  const text = (t: Theme) => t.vars.palette.common[textOnFill(color, t.palette.mode)];
  return { bgcolor: color, color: text, '& .MuiChip-icon': { color: text }, '&:hover, &:focus-visible': { bgcolor: color }, '&.Mui-selected': { outline: '2px solid', outlineOffset: 2 } };
};

// Status text is information: wrap it, never cut it with an ellipsis.
const wrap = { height: 'auto', minHeight: 32, '& .MuiChip-label': { whiteSpace: 'normal', overflow: 'visible', textOverflow: 'clip', py: 0.5 } };

export function Chip({ label, icon, tone, onRemove, removeLabel, onClick, selected, pressed, color, title, className }: ChipProps) {
  return (
    <MuiChip
      label={label}
      icon={icon}
      onClick={onClick}
      onDelete={onRemove}
      deleteIcon={<CloseGlyph label={removeLabel} />}
      title={title}
      aria-pressed={pressed}
      className={[className, selected ? 'Mui-selected' : ''].filter(Boolean).join(' ') || undefined}
      sx={[wrap, ...(color ? [fill(color)] : tone ? [{ '& .MuiChip-icon': { color: (t: Theme) => t.vars.palette[tone].main } }] : [])]}
    />
  );
}

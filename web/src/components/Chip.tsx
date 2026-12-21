import MuiChip from '@mui/material/Chip';
import SvgIcon, { type SvgIconProps } from '@mui/material/SvgIcon';
import type { Theme } from '@mui/material/styles';
import { isLegibleOnSurface } from '../services/color';
import { AppIcon } from './AppIcon';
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
  /** Makes this a filter chip: its icon takes this CSS colour; selected, the icon becomes a check. */
  color?: string;
  title?: string;
  className?: string;
  disabled?: boolean;
  /** A removed item: struck-through name, dashed border, sunken fill (not colour alone). */
  struck?: boolean;
};

// The remove control is a real <button>: labelled, disableable, Enter and Space work. MUI injects className and onClick into deleteIcon; both must reach the button.
const RemoveButton = ({ label, disabled, ...injected }: { label?: string; disabled?: boolean } & SvgIconProps) => (
  <button type="button" aria-label={label} title={label} disabled={disabled} className={injected.className} onClick={injected.onClick as never}>
    <SvgIcon fontSize="small">
      <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
    </SvgIcon>
  </button>
);

// Material 3 filter chip: outlined and plain until selected, then a tonal fill with a check.
const filter = (color: string) => ({
  bgcolor: 'transparent',
  borderColor: (t: Theme) => t.vars.palette.borderStrong,
  '& .MuiChip-icon': { color: (t: Theme) => (isLegibleOnSurface(color, t.palette.mode) ? color : t.vars.palette.text.primary) },
  '&:hover, &:focus-visible': { bgcolor: (t: Theme) => t.vars.palette.surfaceSunken },
  '&.Mui-selected, &.Mui-selected:hover': { bgcolor: (t: Theme) => t.vars.palette.primary.light, borderColor: 'transparent', '& .MuiChip-icon': { color: (t: Theme) => t.vars.palette.primary.main } },
});

const struckSx = { borderStyle: 'dashed', bgcolor: (t: Theme) => t.vars.palette.surfaceSunken, color: (t: Theme) => t.vars.palette.text.secondary, '& .MuiChip-label': { textDecoration: 'line-through' } };

// The X is 20px: an invisible 44px square around it is the touch target (the visible chip stays 32px).
// Keep chips at least 12px apart row to row (gap-y-3) and 4px column to column so squares never overlap; callers that pack tighter lose some of the target.
const removeBtn = { '& .MuiChip-deleteIcon': { position: 'relative', display: 'inline-flex', border: 0, padding: 0, background: 'none', font: 'inherit', color: 'inherit', cursor: 'pointer', '&:disabled': { cursor: 'default' }, '&::after': { content: '""', position: 'absolute', insetBlock: -12, insetInline: -12, zIndex: 1 } } };

// Status text is information: wrap it, never cut it with an ellipsis.
const wrap = { height: 'auto', minHeight: 32, '& .MuiChip-label': { whiteSpace: 'normal', overflow: 'visible', textOverflow: 'clip', py: 0.5 } };

export function Chip({ label, icon, tone, onRemove, removeLabel, onClick, selected, pressed, color, title, className, disabled, struck }: ChipProps) {
  return (
    <MuiChip
      label={label}
      icon={color && selected ? <AppIcon name="check" /> : icon}
      onClick={onClick}
      onDelete={onRemove}
      deleteIcon={<RemoveButton label={removeLabel} disabled={disabled} />}
      // Without onClick the chip is plain text: only the remove button is a tab stop.
      {...(onRemove && !onClick ? { tabIndex: -1, role: 'presentation' } : {})}
      title={title}
      disabled={disabled}
      aria-pressed={pressed}
      className={[className, selected ? 'Mui-selected' : ''].filter(Boolean).join(' ') || undefined}
      sx={[wrap, ...(onRemove ? [removeBtn] : []), ...(color ? [filter(color)] : tone ? [{ '& .MuiChip-icon': { color: (t: Theme) => t.vars.palette[tone].main } }] : []), ...(struck ? [struckSx] : [])]}
    />
  );
}

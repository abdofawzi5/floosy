import { useState } from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';

export interface HeatGridCell {
  day: number;
  /** 0 (none) to 4. Shown as dots too, so meaning never rests on colour. */
  level: number;
  /** Spoken name, e.g. "5 Mar: EGP 120". Omit for days that have not happened. */
  label?: string;
  disabled?: boolean;
  today?: boolean;
}

interface Props {
  cells: readonly HeatGridCell[];
  /** Empty columns before day 1 (Monday first). */
  offset: number;
  /** Seven short weekday names, Monday first. */
  weekdays: readonly string[];
  ariaLabel: string;
  /** Shown until a day is picked. */
  hint: string;
}

const MIX = [0, 20, 40, 70, 100] as const; // % of the primary colour per level
const dots = (l: number): string => (l ? '▪'.repeat(l) : '·');

/** A month calendar whose days are shaded by level. Picking a day reads its label below. */
export function HeatGrid({ cells, offset, weekdays, ariaLabel, hint }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const label = cells.find((c) => c.day === picked)?.label;
  return (
    <div>
      <div role="group" aria-label={ariaLabel} className="grid grid-cols-7 gap-1">
        {weekdays.map((w) => <Typography key={w} variant="caption" color="text.secondary" aria-hidden sx={{ textAlign: 'center' }}>{w}</Typography>)}
        {Array.from({ length: offset }, (_, i) => <div key={`o${i}`} />)}
        {cells.map((c) => (
          <ButtonBase
            key={c.day} disabled={c.disabled} aria-label={c.label} aria-pressed={picked === c.day} onClick={() => setPicked(c.day)}
            sx={{
              minHeight: 44, flexDirection: 'column', borderRadius: 1, border: 1, borderColor: c.today ? 'text.primary' : 'divider', opacity: c.disabled ? 0.45 : 1,
              bgcolor: `color-mix(in srgb, var(--mui-palette-primary-main) ${MIX[c.level] ?? 0}%, transparent)`,
              color: c.level >= 4 ? 'primary.contrastText' : 'text.primary',
              outline: picked === c.day ? '2px solid currentColor' : undefined,
            }}
          >
            <Typography variant="caption" component="span">{c.day}</Typography>
            <Typography variant="caption" component="span" aria-hidden sx={{ lineHeight: 1 }}>{dots(c.level)}</Typography>
          </ButtonBase>
        ))}
      </div>
      <Typography variant="body2" color="text.secondary" aria-live="polite" sx={{ mt: 1 }}>{label ?? hint}</Typography>
    </div>
  );
}

import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';

export interface MeterProps {
  value: number;
  max: number;
  /** Accessible name; the value is read out, so meaning never rests on colour. */
  label: string;
  /** Optional marker position (same scale as value). */
  tick?: number;
  /** Hide from assistive tech when the figure is shown in text next to it. */
  decorative?: boolean;
  /** Bar colour (CSS colour); theme default when omitted. */
  color?: string;
}

const pct = (v: number, max: number): number => (max > 0 ? Math.min(Math.max(v / max, 0), 1) * 100 : 0);

export function Meter({ value, max, label, tick, decorative = false, color }: MeterProps) {
  const a11y = decorative
    ? { 'aria-hidden': true }
    : { role: 'meter', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': value };
  return (
    <Box sx={{ position: 'relative' }}>
      <LinearProgress variant="determinate" value={pct(value, max)} sx={{ height: 8, borderRadius: 4, ...(color && { '& .MuiLinearProgress-bar': { bgcolor: color } }) }} {...a11y} />
      {tick !== undefined && tick > 0 && (
        <Box
          aria-hidden
          sx={{ position: 'absolute', top: -2, bottom: -2, width: 2, bgcolor: 'text.primary', insetInlineStart: `calc(${pct(tick, max)}% - 1px)` }}
        />
      )}
    </Box>
  );
}

import type { ReactNode } from 'react';
import CardActionArea from '@mui/material/CardActionArea';
import MuiCard from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';

interface Props {
  label: string;
  /** Usually a Money node or a count. */
  value: ReactNode;
  chip?: ReactNode;
  hint?: ReactNode;
  /** Makes the whole card one link; its text is the accessible name. */
  href?: string;
}

/** One KPI tile. Put several in a grid. */
export function KpiCard({ label, value, chip, hint, href }: Props) {
  const body = (
    <CardContent className="flex flex-col gap-1">
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h5" component="span">
        {value}
      </Typography>
      {chip}
      {hint && (
        <Typography variant="caption" color="text.secondary">
          {hint}
        </Typography>
      )}
    </CardContent>
  );
  return <MuiCard>{href ? <CardActionArea href={href}>{body}</CardActionArea> : body}</MuiCard>;
}

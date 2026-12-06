import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { topWithOther } from '../services/rank';
import { ListRow } from './ListRow';
import { Meter } from './Meter';
import { StateEmpty } from './StateEmpty';

export type RankRow = {
  id: string;
  label: string;
  /** Left tile (Avatar or icon). */
  tile?: ReactNode;
  /** Bar value; all rows share one scale. */
  value: number;
  /** Amount node (Money). */
  amount: ReactNode;
  caption?: ReactNode;
  budget?: number;
  /** Extra node beside the label (e.g. a "disabled" chip). */
  badge?: ReactNode;
  /** Bar colour (CSS colour, e.g. the category colour). */
  color?: string;
  muted?: boolean;
  isOther?: boolean;
  ariaLabel: string;
};

export type RankListProps = {
  /** Largest first. */
  rows: RankRow[];
  /** Keep the first `top` rows and fold the rest into one row from `makeOther`. */
  top?: number;
  makeOther?: (rest: RankRow[]) => RankRow;
  onDrill?: (id: string) => void;
  empty: { title: string; body?: string; action?: ReactNode };
  /** Muted line under the list (not shown when empty). */
  note?: string;
};

/** Ranked bars on one shared scale, optional budget tick and drill. No domain text or data here. */
export function RankList({ rows, top, makeOther, onDrill, empty, note }: RankListProps) {
  if (!rows.length) return <StateEmpty title={empty.title} body={empty.body} action={empty.action} />;
  const shown = top !== undefined && makeOther ? topWithOther(rows, top, makeOther) : rows;
  const scale = Math.max(...shown.map((r) => Math.max(r.value, r.budget ?? 0)));
  return (
    <>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {shown.map((r) => (
          <Box component="li" key={r.id} sx={{ borderBlockStart: 1, borderColor: 'divider', '&:first-of-type': { borderBlockStart: 0 } }}>
            <ListRow
              lead={r.tile}
              label={r.ariaLabel}
              onClick={r.isOther || !onDrill ? undefined : () => onDrill(r.id)}
              title={
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, color: r.muted ? 'text.secondary' : undefined }}>
                  <span>{r.label} {r.badge}</span>
                  {r.amount}
                </Box>
              }
              meta={
                <>
                  <Meter value={r.value} max={scale} tick={r.budget} color={r.color} label={r.label} decorative />
                  {r.caption && <Box sx={{ mt: 0.5 }}>{r.caption}</Box>}
                </>
              }
            />
          </Box>
        ))}
      </Box>
      {note && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{note}</Typography>}
    </>
  );
}

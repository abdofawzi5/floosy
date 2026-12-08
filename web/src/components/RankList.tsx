import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Button from '@mui/material/Button';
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

export type RankPage = {
  /** Rows shown first. */
  size: number;
  /** Rows added per click. */
  step: number;
  moreLabel: (left: number) => string;
  statusLabel: (shown: number, total: number) => string;
};

export type RankListProps = {
  /** Largest first. */
  rows: RankRow[];
  /** Keep the first `top` rows and fold the rest into one row from `makeOther`. */
  top?: number;
  makeOther?: (rest: RankRow[]) => RankRow;
  /** Opt in to "Load more" paging. Wins over `top`/`makeOther`. */
  page?: RankPage;
  onDrill?: (id: string) => void;
  empty: { title: string; body?: string; action?: ReactNode };
  /** Muted line under the list (not shown when empty). */
  note?: string;
};

/** Ranked bars on one shared scale, optional budget tick and drill. No domain text or data here. */
export function RankList({ rows, top, makeOther, page, onDrill, empty, note }: RankListProps) {
  const [count, setCount] = useState(page?.size ?? 0);
  const rowKey = rows.map((r) => r.id).join('|');
  const [seenKey, setSeenKey] = useState(rowKey);
  // Reset to the first page when the data changes (state adjusted during render, per React docs).
  if (seenKey !== rowKey) { setSeenKey(rowKey); setCount(page?.size ?? 0); }
  const listRef = useRef<HTMLUListElement>(null);
  const focusAt = useRef<number | null>(null);
  useEffect(() => {
    if (focusAt.current === null) return;
    listRef.current?.children[focusAt.current]?.querySelector('button')?.focus();
    focusAt.current = null;
  }, [count]);
  if (!rows.length) return <StateEmpty title={empty.title} body={empty.body} action={empty.action} />;
  const shown = page ? rows.slice(0, count) : top !== undefined && makeOther ? topWithOther(rows, top, makeOther) : rows;
  const left = rows.length - shown.length;
  const more = () => { focusAt.current = shown.length; setCount(count + (page?.step ?? 0)); };
  const scale = Math.max(...shown.map((r) => Math.max(r.value, r.budget ?? 0)));
  return (
    <>
      <Box component="ul" ref={listRef} sx={{ listStyle: 'none', m: 0, p: 0 }}>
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
      {page && (
        <>
          {left > 0 && <Button variant="outlined" fullWidth onClick={more} sx={{ mt: 1, minHeight: 44 }}>{page.moreLabel(left)}</Button>}
          {left > 0 && <Typography role="status" variant="body2" color="text.secondary" sx={{ mt: 1 }}>{page.statusLabel(shown.length, rows.length)}</Typography>}
        </>
      )}
      {note && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{note}</Typography>}
    </>
  );
}

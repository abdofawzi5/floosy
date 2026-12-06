import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Avatar } from '../../components/Avatar';
import { Card } from '../../components/Card';
import { ChargesButton } from '../../components/ChargesButton';
import { Chip } from '../../components/Chip';
import { ListRow } from '../../components/ListRow';
import type { ItemRow } from '../../services/reviewMissingView';
import type { ReviewT } from './shared';

type Props = {
  /** The case letter: B, D, E, F or G. */
  kind: string;
  title: string;
  why: string;
  rows: ItemRow[];
  t: ReviewT;
  onAsk: (k: number) => void;
  onCharges: (rowId: string) => void;
};

/** One "what's missing" card: why it is here, a count, "Ask one by one", and a row per item (tap = ask about that item). */
export function MissingCard({ kind, title, why, rows, t, onAsk, onCharges }: Props) {
  return (
    <Card
      title={title}
      action={(
        <span className="flex items-center gap-2">
          <Chip label={rows.length} />
          <Button data-case={kind} onClick={() => onAsk(0)}>{t('ask')}</Button>
        </span>
      )}
    >
      <Typography variant="body2" color="text.secondary">{why}</Typography>
      <ul className="m-0 list-none p-0">
        {rows.map((r, k) => (
          <li key={r.key}>
            <ListRow
              lead={<Avatar name="" linkLogo={r.linkLogo} size={40} />}
              title={<bdi>{r.title}</bdi>} meta={r.meta ? <bdi>{r.meta}</bdi> : undefined} label={[r.title, r.meta].filter(Boolean).join(', ')}
              onClick={() => onAsk(k)}
              action={r.rowId && r.hasCharges ? <ChargesButton label={t('chg_x', { n: r.title })} onClick={() => onCharges(r.rowId ?? '')} /> : undefined}
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}

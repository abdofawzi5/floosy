import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Avatar } from '../../components/Avatar';
import { Card } from '../../components/Card';
import { ChargesButton } from '../../components/ChargesButton';
import { Chip } from '../../components/Chip';
import { ListRow } from '../../components/ListRow';
import type { AmountSuggestion } from '../../services/subAmountSuggestCalc';
import type { ReviewT } from './shared';

type Props = {
  items: AmountSuggestion[];
  t: ReviewT;
  /** True while a write runs: every button waits. */
  busy: boolean;
  detail: (s: AmountSuggestion) => string;
  onConfirm: (s: AmountSuggestion, k: number) => void;
  onNot: (s: AmountSuggestion) => void;
  onCharges: (linkId: number) => void;
};

/** Card H: charges that share a bank bill with other apps and match exactly one app's price. Confirm links them; "Not this" asks what they are. */
export function SuggestCard({ items, t, busy, detail, onConfirm, onNot, onCharges }: Props) {
  return (
    <Card title={t('h_title')} action={<Chip label={items.length} />}>
      <Typography variant="body2" color="text.secondary">{t('h_sub')}</Typography>
      <ul className="m-0 list-none p-0">
        {items.map((s, k) => {
          const app = s.link.name;
          return (
            <li key={s.link.id} className="border-b border-solid py-1 last:border-b-0" style={{ borderColor: 'var(--mui-palette-divider)' }}>
              <ListRow
                lead={<Avatar name="" linkLogo={s.link.logo_data} size={40} />}
                title={<bdi>{t('h_q', { app })}</bdi>}
                meta={<>{s.link.plan && <div><bdi>{s.link.plan}</bdi></div>}<bdi>{detail(s)}</bdi></>}
                label={`${t('h_q', { app })} ${detail(s)}`}
                action={<ChargesButton label={t('show', { app })} onClick={() => onCharges(s.link.id)} />}
              />
              <div className="flex flex-wrap gap-2 ps-1 pb-2">
                <Button
                  variant="contained" data-suggest-yes={k} disabled={busy} aria-busy={busy} sx={{ minHeight: 44 }}
                  aria-label={t('confirm_x', { n: s.count, app })} startIcon={<AppIcon name="check" />} onClick={() => onConfirm(s, k)}
                >
                  {busy ? t('linking') : t('confirm')}
                </Button>
                <Button variant="outlined" disabled={busy} sx={{ minHeight: 44 }} aria-label={t('not_x', { app })} onClick={() => onNot(s)}>{t('not')}</Button>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

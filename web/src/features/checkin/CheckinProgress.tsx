import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Meter } from '../../components/Meter';
import { checkinStrings } from '../../i18n/checkin';
import { useT } from '../../i18n/useT';
import type { Progress } from '../../services/checkinProgress';

interface Props {
  index: number;
  total: number;
  status: Progress;
  canBack: boolean;
  onBack: () => void;
}

const count = (status: Progress, kind: string): number => Object.values(status).filter((s) => s === kind).length;

/** Back and Close, then "3 of 9", the bar and the three counts. */
export function CheckinProgress({ index, total, status, canBack, onBack }: Props) {
  const t = useT(checkinStrings);
  const of = t('of', { i: Math.min(index + 1, total), n: total });
  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <Button disabled={!canBack} onClick={onBack} sx={{ minHeight: 44 }} startIcon={<span className="inline-flex rtl:-scale-x-100"><AppIcon name="chevron-left" /></span>}>
          {t('back')}
        </Button>
        <Button href="#overview" sx={{ minHeight: 44 }} startIcon={<AppIcon name="x" />}>{t('close')}</Button>
      </div>
      <div className="mb-3 flex flex-col gap-1">
        <Typography variant="body2" aria-live="polite">{of}</Typography>
        <Meter value={Object.keys(status).length} max={total} label={t('progress', { n: Object.keys(status).length, t: total })} />
        <Typography variant="caption" color="text.secondary">
          {t('counts', { a: count(status, 'ok'), b: count(status, 'chg'), c: count(status, 'skp') })}
        </Typography>
      </div>
    </>
  );
}

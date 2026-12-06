import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { checkinStrings } from '../../i18n/checkin';
import { useT } from '../../i18n/useT';

interface Props {
  range: string;
  total: number;
  needCategory: number;
  streak: number;
  left: number;
  onStart: () => void;
}

export function CheckinIntro({ range, total, needCategory, streak, left, onStart }: Props) {
  const t = useT(checkinStrings);
  return (
    <Card title={range}>
      <Typography color="text.secondary">{t('intro')}</Typography>
      <div className="my-3 flex flex-wrap gap-2">
        <Chip label={t('nTx', { n: total })} />
        {needCategory > 0 && <Chip tone="warning" icon={<AppIcon name="triangle-alert" />} label={t('nNeed', { n: needCategory })} />}
        {streak > 0 && <Chip icon={<AppIcon name="sparkles" />} label={t('streak', { n: streak })} />}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="contained" sx={{ minHeight: 44 }} onClick={onStart}>
          {left < total ? `${t('cont')} (${t('left', { n: left })})` : t('start')}
        </Button>
        <Button href="#overview" sx={{ minHeight: 44 }}>{t('later')}</Button>
      </div>
    </Card>
  );
}

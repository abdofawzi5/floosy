import Button from '@mui/material/Button';
import { Avatar } from '../../components/Avatar';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { TxRow } from '../../components/TxRow';
import { reportStrings } from '../../i18n/report';
import { useT } from '../../i18n/useT';
import { money } from '../../services/format';
import type { ReportModel } from '../../services/reportView';
import { useUiStore } from '../../stores/uiStore';
import { DETAIL_PREFIX } from '../transactions/TransactionDetail';

interface Props { model: ReportModel; currency: string; link: string }

export function ReportBiggest({ model, currency, link }: Props) {
  const t = useT(reportStrings);
  const lang = useUiStore((s) => s.lang);
  const open = useUiStore((s) => s.openDialog);
  return (
    <Card title={t('big')} action={<Button variant="text" href={link}>{t('see_all')}</Button>}>
      <ul className="m-0 list-none p-0">
        {model.biggest.map((x) => {
          const title = x.title || t(`kind_${x.kind}`);
          const first = x.kind === 'declined' ? '' : x.spend ? x.categoryName ?? t('uncat') : t(`kind_${x.kind}`);
          const meta = [x.date, first, x.accountName].filter(Boolean).join(' · ');
          const chips = x.chips.map((c) => t(`chip_${c}`));
          return (
            <li key={x.id}>
              <TxRow lead={<Avatar name="" icon={x.icon} color={x.color} size={40} />} title={title} meta={meta} lang={lang} currency={currency}
                amount={x.amount} sign muted={!x.spend} onClick={() => open(`${DETAIL_PREFIX}${x.id}`)}
                chips={chips.length ? <div className="flex gap-1">{chips.map((c) => <Chip key={c} label={c} />)}</div> : undefined}
                label={[title, money(x.amount, currency, lang, { sign: true }), meta, ...chips].join(', ')} />
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

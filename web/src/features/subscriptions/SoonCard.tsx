import Typography from '@mui/material/Typography';
import { Avatar } from '../../components/Avatar';
import { ListRow } from '../../components/ListRow';
import { Money } from '../../components/Money';
import { subscriptionsStrings } from '../../i18n/subscriptions';
import { useT } from '../../i18n/useT';
import { rowModel } from '../../services/subRowCalc';
import { renewText } from '../../services/subRowText';
import { renewing } from '../../services/subSummaryCalc';
import { useUiStore } from '../../stores/uiStore';
import type { SubDialogApi } from './dialogs';
import { useSoonCard } from './hooks';
import { SubCardFrame } from './SubCardFrame';

/** Subscriptions renewing in the next 7 days. */
export function SoonCard({ api }: { api: SubDialogApi }) {
  const t = useT(subscriptionsStrings);
  const lang = useUiStore((s) => s.lang);
  return (
    <SubCardFrame card={useSoonCard()} title={t('d7')} rows={2}>
      {({ every, ctx }) => {
        const list = renewing(every, ctx.today).map((r) => rowModel(r, ctx));
        if (!list.length) return <Typography color="text.secondary">{t('none_7')}</Typography>;
        return list.map((m) => (
          <ListRow
            key={m.id}
            lead={<Avatar name={m.name} linkLogo={m.linkLogo} merchantLogo={m.merchantLogo} />}
            title={<bdi>{m.name}</bdi>}
            meta={renewText(m.renew, lang, t)}
            end={<><Money amount={m.price} currency={m.currency} lang={lang} /> <Typography variant="caption" color="text.secondary">{t(m.cycle === 'Yearly' ? 'a_year' : 'a_month')}</Typography></>}
            label={t('edit_x', { n: m.name })}
            onClick={() => api.open({ kind: 'link', rowId: m.id })}
          />
        ));
      }}
    </SubCardFrame>
  );
}

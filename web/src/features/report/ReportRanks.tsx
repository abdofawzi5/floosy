import Button from '@mui/material/Button';
import { Avatar } from '../../components/Avatar';
import { Card } from '../../components/Card';
import { Money } from '../../components/Money';
import { RankList, type RankRow } from '../../components/RankList';
import { reportStrings } from '../../i18n/report';
import { useT } from '../../i18n/useT';
import { money } from '../../services/format';
import type { RankItem, ReportModel } from '../../services/reportView';
import { txLink, type ReportState } from '../../services/reportParams';
import { useUiStore } from '../../stores/uiStore';

interface Props { model: ReportModel; currency: string; state: ReportState }

export function ReportRanks({ model, currency, state }: Props) {
  const t = useT(reportStrings);
  const lang = useUiStore((s) => s.lang);
  const rows = (items: RankItem[]): RankRow[] => items.map((r) => {
    const label = r.isOther ? t('other') : r.label;
    const caption = r.isOther ? t('inc', { n: r.includes }) : t(r.count === 1 ? 'n1' : 'n', { n: r.count });
    return {
      id: r.id, label, value: r.spent, caption, isOther: r.isOther, muted: r.disabled, color: r.color,
      tile: <Avatar name={r.icon ? '' : label} icon={r.icon} color={r.color} size={36} />,
      amount: <Money amount={r.spent} currency={currency} lang={lang} />,
      ariaLabel: `${label}: ${money(r.spent, currency, lang)}. ${caption}.${r.isOther ? '' : ` ${t('drill')}`}`,
    };
  });
  const go = (key: string) => (id: string) => { location.hash = txLink(state, { [key]: id }); };
  return (
    <>
      <div className="md:col-span-2">
        <Card title={t('by_cat')}>
          <RankList rows={rows(model.cats)} onDrill={go('category')} empty={{ title: t('empty'), body: t('empty_b') }} />
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card title={t('by_tag')}>
          <RankList rows={rows(model.tags)} onDrill={go('tag')} note={t('tag_note')}
            empty={{ title: t('tag_empty'), body: t('tag_empty_b'), action: <Button variant="outlined" href="#settings?tab=tags">{t('tag_manage')}</Button> }} />
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card title={t('by_mer')}>
          <RankList rows={rows(model.merchants)} onDrill={go('merchant')} note={t('mer_note')} empty={{ title: t('mer_empty'), body: t('mer_empty_b') }} />
        </Card>
      </div>
    </>
  );
}

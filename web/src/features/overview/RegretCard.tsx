import Typography from '@mui/material/Typography';
import { Avatar } from '../../components/Avatar';
import { Card } from '../../components/Card';
import { Money } from '../../components/Money';
import { RankList, type RankRow } from '../../components/RankList';
import { overviewInsightStrings } from '../../i18n/overviewInsights';
import { useT } from '../../i18n/useT';
import { monthLabel } from '../../services/format';
import { name, palVar } from '../../services/referenceHelpers';
import { useUiStore } from '../../stores/uiStore';
import { InsightState } from './InsightState';
import { useRegretCard } from './insightBHooks';

/** Spending marked "not worth it" this month, by category. It is not part of the totals above. */
export function RegretCard({ month }: { month: string }) {
  const t = useT(overviewInsightStrings);
  const lang = useUiStore((s) => s.lang);
  const { rows, categories, pending, failed, retry } = useRegretCard(month);
  if (failed || pending || !rows) return <InsightState title={t('rgTitle')} failed={failed} retry={retry} />;
  const m = monthLabel(month, lang);
  const total = rows.reduce((s, r) => s + r.egp, 0);
  const list: RankRow[] = rows.map((r) => {
    const cat = categories.find((c) => c.id === r.categoryId);
    const label = cat ? name(cat, lang) : t('uncat');
    const count = t('rgN', { n: r.count });
    return {
      id: r.categoryId ?? 'uncategorised', label, value: r.egp, color: cat ? palVar(cat.color, cat.color_hex) : undefined, caption: count,
      tile: <Avatar name="" icon={cat?.icon} color={cat ? palVar(cat.color, cat.color_hex) : undefined} size={36} />,
      amount: <Money amount={r.egp} currency="EGP" lang={lang} />, ariaLabel: `${label}: ${count}`,
    };
  });
  return (
    <Card title={t('rgTitle')}>
      <div className="flex flex-col gap-2">
        <Typography variant="body2" color="text.secondary">{t('rgSub', { m })}</Typography>
        {rows.length > 0 && <Typography variant="h4" component="p"><Money amount={total} currency="EGP" lang={lang} /> <Typography component="span" variant="body2" color="text.secondary">{t('rgTotal')}</Typography></Typography>}
        <RankList rows={list} empty={{ title: t('rgEmpty', { m }), body: t('rgEmptyB') }} />
      </div>
    </Card>
  );
}

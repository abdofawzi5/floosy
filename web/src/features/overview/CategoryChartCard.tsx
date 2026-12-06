import Button from '@mui/material/Button';
import { AppIcon } from '../../components/AppIcon';
import { Avatar } from '../../components/Avatar';
import { BarChart } from '../../components/BarChart';
import { Card } from '../../components/Card';
import { ChartCard } from '../../components/ChartCard';
import { Chip } from '../../components/Chip';
import { DataTable } from '../../components/DataTable';
import { Money } from '../../components/Money';
import { RankList, type RankRow } from '../../components/RankList';
import { overviewChartStrings } from '../../i18n/overviewCharts';
import { useT } from '../../i18n/useT';
import { money } from '../../services/format';
import { useUiStore } from '../../stores/uiStore';
import { ChartState } from './ChartState';
import { useCategoryCard, useTagCard } from './chartHooks';

const go = (key: string, month: string) => (id: string) => { location.hash = `#transactions?${key}=${encodeURIComponent(id)}&month=${month}`; };

/** Where it went (with budgets), spending by tag, and the share chart. */
export function CategoryChartCard({ month }: { month: string }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <WhereCard month={month} />
      <TagCard month={month} />
      <ShareCard month={month} />
    </div>
  );
}

function WhereCard({ month }: { month: string }) {
  const t = useT(overviewChartStrings);
  const lang = useUiStore((s) => s.lang);
  const { currency, items, hidden, pending, failed, retry } = useCategoryCard(month);
  if (hidden) return null;
  if (failed || pending || !items) return <ChartState title={t('cat')} failed={failed} retry={retry} />;
  const P = (v: number) => money(v, currency, lang);
  const rows: RankRow[] = items.map((r) => {
    const label = r.label ?? t('uncat');
    const caption = r.state === 'over' ? t('over', { a: P(r.diff) }) : r.state === 'of' ? t('of', { a: P(r.budget ?? 0) }) : t('none');
    return {
      id: r.id, label, value: r.spent, budget: r.budget ?? undefined, muted: r.id === 'uncategorised', color: r.color,
      tile: <Avatar name="" icon={r.icon} color={r.color} size={36} />,
      amount: <Money amount={r.spent} currency={currency} lang={lang} />,
      badge: r.disabled ? <Chip label={t('disabled')} /> : undefined,
      caption: r.state === 'over' ? <Chip tone="warning" icon={<AppIcon name="triangle-alert" />} label={caption} /> : caption,
      ariaLabel: `${label}${r.disabled ? `, ${t('disabled')}` : ''}: ${P(r.spent)}. ${caption}. ${t('drill')}`,
    };
  });
  const other = (rest: RankRow[]): RankRow => {
    const spent = rest.reduce((a, r) => a + r.value, 0), inc = t('inc', { n: rest.map((r) => r.label).join(lang === 'ar' ? '، ' : ', ') });
    return { id: 'other', label: t('other'), value: spent, caption: inc, isOther: true, tile: <Avatar name="" icon="tag" size={36} />,
      amount: <Money amount={spent} currency={currency} lang={lang} />, ariaLabel: `${t('other')}: ${P(spent)}. ${inc}` };
  };
  const all = items.length > 0 && <Button variant="text" href={`#transactions?month=${month}`}>{t('allCats')}</Button>;
  return (
    <Card title={t('cat')} action={all || undefined}>
      <RankList rows={rows} top={5} makeOther={other} onDrill={go('category', month)} empty={{ title: t('catEmpty'), body: t('catEmptyB') }} />
    </Card>
  );
}

function TagCard({ month }: { month: string }) {
  const t = useT(overviewChartStrings);
  const lang = useUiStore((s) => s.lang);
  const { currency, items, hidden, pending } = useTagCard(month);
  if (hidden) return null;
  if (pending || !items) return <ChartState title={t('tags')} failed={false} retry={() => undefined} />;
  const P = (v: number) => money(v, currency, lang);
  const rows: RankRow[] = items.map((r) => {
    const caption = r.count === 1 ? t('tagN1') : t('tagN', { n: r.count });
    return {
      id: r.id, label: r.label, value: r.spent, caption, muted: r.disabled, color: r.color,
      tile: <Avatar name="" icon="tag" color={r.color} size={36} />,
      amount: <Money amount={r.spent} currency={currency} lang={lang} />,
      badge: r.disabled ? <Chip label={t('disabled')} /> : undefined,
      ariaLabel: `${r.label}${r.disabled ? `, ${t('disabled')}` : ''}: ${P(r.spent)}. ${caption}. ${t('drill')}`,
    };
  });
  const other = (rest: RankRow[]): RankRow => {
    const spent = rest.reduce((a, r) => a + r.value, 0), inc = t('inc', { n: rest.map((r) => r.label).join(lang === 'ar' ? '، ' : ', ') });
    return { id: 'other', label: t('other'), value: spent, caption: inc, isOther: true, tile: <Avatar name="" icon="tag" size={36} />,
      amount: <Money amount={spent} currency={currency} lang={lang} />, ariaLabel: `${t('other')}: ${P(spent)}. ${inc}` };
  };
  return (
    <Card title={t('tags')} action={<Button variant="text" href="#settings?tab=tags">{t('allTags')}</Button>}>
      <RankList rows={rows} top={5} makeOther={other} onDrill={go('tag', month)} note={t('tagNote')}
        empty={{ title: t('tagEmpty'), body: t('tagEmptyB'), action: <Button variant="outlined" href="#settings?tab=tags">{t('tagManage')}</Button> }} />
    </Card>
  );
}

function ShareCard({ month }: { month: string }) {
  const t = useT(overviewChartStrings);
  const lang = useUiStore((s) => s.lang);
  const { currency, share, hidden, pending, failed, retry } = useCategoryCard(month);
  if (hidden) return null;
  if (failed || pending || !share) return <ChartState title={t('share')} failed={failed} retry={retry} />;
  const labels = { table: t('table'), chart: t('chart') };
  if (!share.slices.length) return <ChartCard title={t('share')} chart={null} table={null} labels={labels} empty={{ title: t('catEmpty'), body: t('catEmptyB') }} />;
  const nameOf = (id: string, label: string | null) => (id === 'other' ? t('other') : label ?? t('uncat'));
  const P = (v: number) => money(v, currency, lang);
  const alt = t('shareAlt', { s: share.slices.map((s) => `${nameOf(s.id, s.label)} ${t('pct', { p: s.p })} ${P(s.v)}`).join('; ') });
  const rows = share.slices.map((s) => [
    <span key={s.id}>{nameOf(s.id, s.label)}{s.includes && <small> ({t('inc', { n: s.includes })})</small>}</span>,
    `${s.p}%`, <Money key="a" amount={s.v} currency={currency} lang={lang} />,
  ]);
  const table = <DataTable caption={alt} heads={[t('tCat'), t('tShare'), t('tAmount')]} rows={rows} numericCols={[1, 2]} />;
  const chart = share.chart
    ? <BarChart points={share.slices.map((s) => ({ key: s.id, value: s.v, label: `${nameOf(s.id, s.label)} · ${t('pct', { p: s.p })}`, tick: `${s.p}%` }))}
        format={P} ariaLabel={alt} help={t('shareHelp')} />
    : table;
  return <div className="lg:col-span-2"><ChartCard title={t('share')} sub={share.chart ? t('shareSub') : t('few')} labels={labels} chart={chart} table={table} /></div>;
}

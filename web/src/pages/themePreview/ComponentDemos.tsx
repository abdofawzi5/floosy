import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { AppDialog } from '../../components/AppDialog';
import { AppIcon } from '../../components/AppIcon';
import { Avatar } from '../../components/Avatar';
import { BarChart } from '../../components/BarChart';
import { Card } from '../../components/Card';
import { CategoryChip } from '../../components/CategoryChip';
import { ChartCard } from '../../components/ChartCard';
import { Chip } from '../../components/Chip';
import { ColorField } from '../../components/ColorField';
import { Combobox } from '../../components/Combobox';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/DataTable';
import { DateRange } from '../../components/DateRange';
import { Disclosure } from '../../components/Disclosure';
import { Field } from '../../components/Field';
import { GroupBlock } from '../../components/GroupBlock';
import { IconPicker } from '../../components/IconPicker';
import { KpiCard } from '../../components/KpiCard';
import { ListRow } from '../../components/ListRow';
import { Meter } from '../../components/Meter';
import { Money } from '../../components/Money';
import { MonthPicker } from '../../components/MonthPicker';
import { Notice } from '../../components/Notice';
import { PageHeader } from '../../components/PageHeader';
import { RankList } from '../../components/RankList';
import { RatingToggle } from '../../components/RatingToggle';
import { Segmented } from '../../components/Segmented';
import { StateEmpty } from '../../components/StateEmpty';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { Switch } from '../../components/Switch';
import { Tabs } from '../../components/Tabs';
import { TagChip } from '../../components/TagChip';
import { TagToggles } from '../../components/TagToggles';
import { Toast } from '../../components/Toast';
import { TxRow } from '../../components/TxRow';
import { dateControlStrings } from '../../i18n/dateControls';
import { colorFieldStrings, iconPickerStrings } from '../../i18n/pickers';
import { componentDemoStrings as strings, type Lang } from '../../i18n/themePreview';
import { translate } from '../../i18n/useT';
import { rangePresets } from '../../services/dates';
import { useToastStore } from '../../stores/toastStore';
import { useComponentDemos } from './useThemePreview';

const MONTHS = ['2025-01', '2025-02', '2025-03'];
const noop = () => undefined;

/** Every shared component with made-up data, so the owner can check it in both themes and languages. */
export function ComponentDemos({ lang }: { lang: Lang }) {
  const t = strings[lang];
  const dc = dateControlStrings[lang];
  const { dialog, setDialog, value, set } = useComponentDemos();
  const options = [
    { value: 'a', label: t.groceries }, { value: 'b', label: t.transport }, { value: 'c', label: t.food, sub: t.note },
  ];
  const points = [
    { key: 'w1', value: 120, label: t.w1, tick: t.t1 }, { key: 'w2', value: 340, label: t.w2, tick: t.t2 },
    { key: 'w3', value: 220, label: t.w3, tick: t.t3 }, { key: 'w4', value: 90, label: t.w4, tick: t.t4 },
  ];
  const fmt = (n: number) => String(n);
  const combo = { label: t.category, options, placeholder: t.search, noOptionsText: t.noMatch, clearText: t.clear, openText: t.open, closeText: t.closeList };
  const tags = [{ id: 'a', name: t.tagA }, { id: 'b', name: t.tagB, fromText: t.from }, { id: 'c', name: t.off, disabledLabel: t.off }];
  const rows = [
    { id: 'r1', label: t.groceries, value: 300, amount: <Money amount={300} lang={lang} />, ariaLabel: t.groceries, tile: <Avatar name="" icon="shopping-cart" size={32} /> },
    { id: 'r2', label: t.transport, value: 120, amount: <Money amount={120} lang={lang} />, ariaLabel: t.transport, budget: 100 },
    { id: 'r3', label: t.food, value: 60, amount: <Money amount={60} lang={lang} />, ariaLabel: t.food },
  ];

  return (
    <Box className="flex flex-col gap-4">
      <Box component="h2" className="text-xl font-semibold">{t.heading}</Box>
      <PageHeader title={t.pageTitle} updated={t.updated} month={<MonthPicker months={MONTHS} value={value.month} onChange={set('month')} lang={lang} labels={dc} />} actions={<Button variant="outlined">{t.edit}</Button>} />
      <Box className="grid gap-4 md:grid-cols-2">
        <KpiCard label={t.kpi} value={<Money amount={1234.5} lang={lang} />} hint={t.kpiHint} chip={<Chip label={t.groceries} tone="success" />} />
        <Card title={t.cardTitle} action={<Button>{t.edit}</Button>}>
          <Box className="flex flex-wrap items-center gap-2">
            <Avatar name={t.merchant} size={40} />
            <Avatar name="" icon="coffee" />
            <AppIcon name="tag" label={t.tags} />
            <Chip label={t.groceries} />
            <Chip label={t.tagA} onRemove={noop} removeLabel={t.clear} />
            <Chip label={t.food} onClick={noop} selected />
            <Chip label={t.warn} tone="warning" />
            <CategoryChip name={t.transport} disabledLabel={t.off} />
            <TagChip name={t.tagB} fromText={t.from} outsideText={t.outside} />
          </Box>
        </Card>
      </Box>
      <TagToggles label={t.tags} tags={tags} selected={value.tags} onChange={set('tags')} />
      <ChartCard
        title={t.chartTitle} sub={t.chartSub} labels={{ table: t.showTable, chart: t.showChart }}
        chart={<BarChart points={points} format={fmt} ariaLabel={t.chartLabel} help={t.chartHelp} onSelect={noop} />}
        table={<DataTable caption={t.chartTitle} heads={[t.head1, t.head2]} rows={points.map((p) => [p.label, <Money key={p.key} amount={p.value} lang={lang} />])} numericCols={[1]} onRowClick={noop} rowLabel={(i) => points[i]?.label ?? ''} rowDisabled={(i) => i === 3} />}
      />
      <Meter value={60} max={100} tick={80} label={t.meter} />
      <RankList rows={rows} top={2} makeOther={(rest) => ({ id: 'other', label: t.other, value: rest.reduce((s, r) => s + r.value, 0), amount: <Money amount={rest.reduce((s, r) => s + r.value, 0)} lang={lang} />, ariaLabel: t.other, isOther: true })} onDrill={noop} empty={{ title: t.emptyTitle }} note={t.rankNote} />
      <RankList rows={rows} page={{ size: 2, step: 2, moreLabel: (n) => `${t.more} (${n})`, statusLabel: (s, n) => `${s} / ${n}` }} onDrill={noop} empty={{ title: t.emptyTitle }} />
      <GroupBlock title={t.group} meta={t.groupMeta} totalLabel={t.total} totals={<Money amount={480} lang={lang} />} lead={<AppIcon name="calendar" />}>
        <TxRow title={t.merchant} meta={t.meta} amount={-85} lang={lang} sign chips={<CategoryChip name={t.food} />} onClick={noop} label={t.merchant} />
        <TxRow title={t.merchant} meta={t.meta} amount={-40} lang={lang} sign muted struck />
        <ListRow title={t.merchant} meta={t.meta} chip={<Chip label={t.tagA} />} end={<Money amount={15} lang={lang} />} onClick={noop} label={t.merchant} />
      </GroupBlock>
      <Disclosure label={t.more}>{t.moreBody}</Disclosure>
      <Notice title={t.info} body={t.infoBody} />
      <Notice kind="warn" title={t.warn} body={t.warnBody} />
      <Notice kind="err" title={t.err} body={t.errBody} actions={<Button>{t.retry}</Button>} />
      <Box className="grid gap-4 md:grid-cols-3">
        <StateEmpty title={t.emptyTitle} body={t.emptyBody} />
        <StateError title={t.errTitle} body={t.errBody} retryLabel={t.retry} onRetry={noop} />
        <StateLoading label={t.loading} />
      </Box>
      <Box className="flex flex-col gap-4">
        <Switch checked={value.notify} label={t.notify} onChange={set('notify')} />
        <Combobox {...combo} value={value.combo} onChange={set('combo')} />
        <Combobox {...combo} label={t.categories} multiple value={value.multi} onChange={set('multi')} />
        <Segmented label={t.view} value={value.seg} onChange={set('seg')} items={[{ value: 'day', label: t.day }, { value: 'week', label: t.week }, { value: 'month', label: t.monthOpt }]} />
        <Tabs label={t.sections} active={value.tab} onChange={set('tab')} items={[{ id: 'summary', label: t.summary }, { id: 'details', label: t.details }]} />
        <RatingToggle label={t.rating} yesLabel={t.yes} noLabel={t.no} value={value.rating} onChange={set('rating')} />
        <Field id="demo-nick" label={t.nickname} help={t.nicknameHelp} control={(p) => <TextField {...p} size="small" />} />
        <Field id="demo-nick-err" label={t.nickname} error={t.nicknameError} control={(p) => <TextField {...p} size="small" />} />
        <DateRange from={value.from} to={value.to} presets={rangePresets('2025-03-15', dc.presetNames)} labels={dc} onChange={(r) => { set('from')(r.from); set('to')(r.to); }} />
        <ColorField name="demo-color" value={value.color} onChange={set('color')} t={(key, vars) => translate(colorFieldStrings, lang, key, vars)} />
      </Box>
      <Box className="flex flex-wrap gap-2">
        <Button variant="outlined" onClick={() => setDialog('app')}>{t.openApp}</Button>
        <Button variant="outlined" onClick={() => setDialog('confirm')}>{t.openConfirm}</Button>
        <Button variant="outlined" onClick={() => setDialog('icon')}>{t.openIcons}</Button>
        <Button variant="outlined" onClick={() => useToastStore.getState().show(t.toast, { label: t.undo, onClick: noop })}>{t.showToast}</Button>
      </Box>
      <AppDialog open={dialog === 'app'} title={t.appTitle} closeLabel={t.close} cancelLabel={t.cancel} onClose={() => setDialog(null)} primary={{ label: t.save, onClick: () => setDialog(null) }}>{t.appBody}</AppDialog>
      <ConfirmDialog open={dialog === 'confirm'} title={t.confirmTitle} body={t.confirmBody} confirmLabel={t.confirm} cancelLabel={t.cancel} closeLabel={t.close} onConfirm={() => setDialog(null)} onCancel={() => setDialog(null)} />
      <IconPicker open={dialog === 'icon'} current={value.icon} onPick={(name) => { set('icon')(name); setDialog(null); }} onClose={() => setDialog(null)} closeLabel={t.close} cancelLabel={t.cancel} t={(key, vars) => translate(iconPickerStrings, lang, key, vars)} suggested={[{ value: 'utensils', label: t.food }, { value: 'car', label: t.transport }]} />
      <Toast />
    </Box>
  );
}

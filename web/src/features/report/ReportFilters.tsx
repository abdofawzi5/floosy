import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { Combobox, type ComboOption } from '../../components/Combobox';
import { DateRange } from '../../components/DateRange';
import { reportStrings } from '../../i18n/report';
import { useT } from '../../i18n/useT';
import { rangePresets } from '../../services/dates';
import type { RangeIssue } from '../../services/dateRangeIssue';
import { fmtRange } from '../../services/tagRangeCalc';
import { anyFilter, type ReportState } from '../../services/reportParams';
import type { FilterOptions } from '../../services/reportView';
import { useUiStore } from '../../stores/uiStore';

interface Props {
  applied: ReportState;
  input: { from: string; to: string };
  issue: RangeIssue;
  today: string;
  options: FilterOptions;
  onRange: (r: { from: string; to: string }) => void;
  onList: (key: 'cat' | 'tag' | 'merchant', v: string[]) => void;
  onClear: () => void;
}

export function ReportFilters({ applied, input, issue, today, options, onRange, onList, onClear }: Props) {
  const t = useT(reportStrings);
  const lang = useUiStore((s) => s.lang);
  const presets = rangePresets(today, { month: t('p_month'), last: t('p_last'), three: t('p_three'), year: t('p_year') });
  const labels = {
    from: t('from'), to: t('to'), incl: t('incl'), group: t('group'), presets: t('presets'), showing: '',
    missingFrom: t('miss_from'), missingTo: t('miss_to'), reversed: t('reversed'), invalid: t('invalid'),
  };
  const multi = (key: 'cat' | 'tag' | 'merchant', label: string, all: string, opts: ComboOption[]) => (
    <Combobox multiple label={label} placeholder={all} options={opts} value={applied[key]} onChange={(v) => onList(key, v)}
      noOptionsText={t('noOptions')} clearText={t('clr')} openText={t('open')} closeText={t('close')} />
  );
  return (
    <Card title={t('filters')} action={anyFilter(applied) ? <Button variant="text" onClick={onClear}>{t('clear')}</Button> : undefined}>
      <div className="flex flex-col gap-4">
        <DateRange from={input.from} to={input.to} onChange={onRange} presets={presets} labels={labels} />
        {issue && <Typography variant="body2" color="text.secondary">{t('showing', { r: fmtRange(applied.from, applied.to, lang, today) })}</Typography>}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {multi('cat', t('f_cat'), t('all_cat'), options.cat)}
          {multi('tag', t('f_tag'), t('all_tag'), options.tag)}
          {multi('merchant', t('f_mer'), t('all_mer'), options.merchant)}
        </div>
        <Typography variant="body2" color="text.secondary">{t('rule')}</Typography>
      </div>
    </Card>
  );
}

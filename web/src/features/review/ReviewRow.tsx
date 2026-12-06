import { useState } from 'react';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Avatar } from '../../components/Avatar';
import { ChargesButton } from '../../components/ChargesButton';
import type { ComboOption } from '../../components/Combobox';
import { Disclosure } from '../../components/Disclosure';
import { TxRow } from '../../components/TxRow';
import { dateWithYear, money } from '../../services/format';
import type { ReviewRow as Row } from '../../services/reviewCalc';
import type { Suggestion } from '../../services/reviewSuggestCalc';
import { CategoryPick } from './CategoryPick';
import { RulePanel } from './RulePanel';
import type { Lang, ReviewT } from './shared';
import type { RuleInput } from './useReviewPage';

type Props = {
  row: Row;
  name: string;
  allIds: string[];
  t: ReviewT;
  lang: Lang;
  options: ComboOption[];
  suggestion?: Suggestion;
  suggestionName: string;
  suggestedCategory: string;
  /** A write is in flight: Assign and Save rule are disabled. */
  busy: boolean;
  checked: boolean;
  onCheck: (on: boolean) => void;
  onCharges: () => void;
  onAssign: (ids: string[], category: string, rule?: RuleInput) => Promise<{ ok: boolean; ruleSaved: boolean }>;
};

/** One uncategorised merchant: select, summary, category picker (suggestion preselected), Assign, details with the example SMS and a rule. */
export function ReviewRow({ row, name, allIds, t, lang, options, suggestion, suggestionName, suggestedCategory, busy, checked, onCheck, onCharges, onAssign }: Props) {
  const [pick, setPick] = useState<string | null>(null);
  const [warn, setWarn] = useState(false);
  const id = row.merchant_id;
  const value = pick ?? suggestion?.category_id ?? null;
  const suggested = suggestion !== undefined && value === suggestion.category_id;
  const charges = row.tx_count === 1 ? t('charge1') : t('charges', { n: row.tx_count });
  const when = t('last_seen', { d: dateWithYear(row.last_seen ?? '', lang) });
  const label = suggested ? t('cat_for_sug', { m: name, c: suggestedCategory }) : t('cat_for', { m: name });
  const needCategory = () => setWarn(true);
  return (
    <div className="flex items-start border-b border-solid" style={{ borderColor: 'var(--mui-palette-divider)' }}>
      <Checkbox checked={checked} onChange={(e) => onCheck(e.target.checked)} slotProps={{ input: { 'aria-label': name } }} sx={{ p: 1.5 }} />
      <div className="min-w-0 flex-1 pb-3">
        <TxRow
          lead={<Avatar name="" size={40} />}
          title={name} heading="h2" lang={lang} amount={row.total_egp}
          meta={`${name !== id ? `${id} · ` : ''}${charges} · ${when}`}
          label={t('total_of', { n: name, a: money(row.total_egp, 'EGP', lang) })}
          action={<ChargesButton label={t('chg_x', { n: name })} onClick={onCharges} />}
        />
        {suggested && (
          <Typography variant="body2" color="text.secondary" className="flex items-center gap-1 ps-1">
            <AppIcon name="sparkles" />{t('suggested', { m: suggestionName })}
          </Typography>
        )}
        <div className="mt-1 flex flex-col gap-2 ps-1 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1" data-review-pick>
            <CategoryPick label={label} value={value} options={options} t={t} onChange={(v) => { setPick(v); setWarn(false); }} />
          </div>
          <Button variant="contained" sx={{ minHeight: 44 }} disabled={busy} onClick={() => (value ? void onAssign([id], value) : needCategory())}>{t('assign')}</Button>
        </div>
        {warn && <Typography role="alert" variant="body2" color="error" className="ps-1 pt-1">{t('pick_first')}</Typography>}
        <Disclosure label={`${t('details')}: ${name}`}>
          <div className="flex flex-col gap-3 ps-1 pt-2">
            {row.example_sms && (
              <div>
                <Typography variant="subtitle2" component="h4">{t('example')}</Typography>
                <Typography variant="body2" dir="ltr" className="[overflow-wrap:anywhere]">{row.example_sms}</Typography>
              </div>
            )}
            <RulePanel merchantId={id} allIds={allIds} t={t} category={value} onNeedCategory={needCategory} busy={busy} onAssign={onAssign} />
          </div>
        </Disclosure>
      </div>
    </div>
  );
}

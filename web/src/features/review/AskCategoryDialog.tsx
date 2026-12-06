import { useState } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppDialog } from '../../components/AppDialog';
import type { ComboOption } from '../../components/Combobox';
import { dateWithYear } from '../../services/format';
import type { ReviewRow } from '../../services/reviewCalc';
import type { Suggestion } from '../../services/reviewSuggestCalc';
import { CategoryPick } from './CategoryPick';
import type { Lang, ReviewT } from './shared';

type Props = {
  /** A snapshot taken when the walk started, so the questions do not shift while rows leave the list. */
  rows: ReviewRow[];
  t: ReviewT;
  lang: Lang;
  options: ComboOption[];
  suggestions: Map<string, Suggestion>;
  catName: (id: string) => string;
  nameOf: (id: string) => string;
  onAssign: (id: string, category: string) => Promise<{ ok: boolean }>;
  /** A write is in flight: Assign is disabled. */
  busy?: boolean;
  onClose: () => void;
};

/** "Ask one by one": one merchant at a time, same write as the inline Assign (no rule). Mount only while open. */
export function AskCategoryDialog({ rows, t, lang, options, suggestions, catName, nameOf, onAssign, busy = false, onClose }: Props) {
  const [k, setK] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [warn, setWarn] = useState(false);
  const row = rows[k];
  if (!row) return null;
  const id = row.merchant_id;
  const name = nameOf(id);
  const sg = suggestions.get(id);
  const next = () => { setPick(null); setWarn(false); if (k + 1 < rows.length) setK(k + 1); else onClose(); };
  const save = async () => {
    if (!pick) return setWarn(true);
    // A failed write keeps the walk on this merchant (the page already toasted).
    if ((await onAssign(id, pick)).ok) next();
  };
  const hint = t('hint_cat', { c: row.tx_count === 1 ? t('charge1') : t('charges', { n: row.tx_count }), d: t('last_seen', { d: dateWithYear(row.last_seen ?? '', lang) }) });
  return (
    <AppDialog
      open title={t('q_cat', { m: name })} closeLabel={t('close')} cancelLabel={t('close')} onClose={onClose}
      lead={{ label: t('skip'), onClick: next, danger: false }} primary={{ label: t('assign'), onClick: () => void save(), disabled: busy }}
    >
      <div key={id} className="flex flex-col gap-3">
        {rows.length > 1 && <Typography variant="body2" color="text.secondary">{t('of', { i: k + 1, n: rows.length })}</Typography>}
        <Typography variant="body2" color="text.secondary">{hint}</Typography>
        {sg && (
          <div className="flex flex-wrap items-center gap-2">
            <Typography variant="body2">{t('suggested', { m: nameOf(sg.likeId) })}</Typography>
            <Button variant="outlined" onClick={() => { setPick(sg.category_id); setWarn(false); }}>{t('use_cat', { c: catName(sg.category_id) })}</Button>
          </div>
        )}
        <CategoryPick label={t('cat_for', { m: name })} value={pick} options={options} t={t} onChange={(v) => { setPick(v); setWarn(false); }} />
        {warn && <Typography role="alert" variant="body2" color="error">{t('pick_first')}</Typography>}
      </div>
    </AppDialog>
  );
}

import { useMemo, useState } from 'react';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Field } from '../../components/Field';
import { Notice } from '../../components/Notice';
import { checkRule, otherMatches, type RuleIssue } from '../../services/reviewCalc';
import type { RuleInput } from './useReviewPage';
import type { ReviewT } from './shared';

const ISSUE = { empty: 'pattern_err', invalid: 'bad_pat', unsupported: 'bad_syntax', nomatch: 'no_match' } as const satisfies Record<RuleIssue, string>;
const LIST_MAX = 3;

type Props = {
  merchantId: string;
  allIds: string[];
  t: ReviewT;
  /** The row's chosen category, or null when none (the panel then asks the row to warn). */
  category: string | null;
  onNeedCategory: () => void;
  /** A write is in flight: Save is disabled. */
  busy: boolean;
  onAssign: (ids: string[], category: string, rule: RuleInput) => Promise<{ ok: boolean; ruleSaved: boolean }>;
};

/** "Make a rule" inside a row's details: pattern, a live note on other merchants it catches, save. */
export function RulePanel({ merchantId, allIds, t, category, onNeedCategory, busy, onAssign }: Props) {
  const [pat, setPat] = useState(merchantId);
  const [saved, setSaved] = useState(false);
  const [issue, setIssue] = useState<RuleIssue | null>(null);
  const live = useMemo(() => checkRule(merchantId, pat), [merchantId, pat]);
  const others = useMemo(() => (saved || live.issue === 'invalid' || live.issue === 'unsupported' || live.issue === 'empty' ? [] : otherMatches(live.pattern, allIds, [merchantId])), [saved, live, allIds, merchantId]);

  const save = async () => {
    if (!category) return onNeedCategory();
    if (live.issue) return setIssue(live.issue);
    const r = await onAssign([merchantId], category, { pattern: live.pattern, saved });
    if (r.ruleSaved) setSaved(true);
  };
  const list = others.length > LIST_MAX ? t('and_more', { list: others.slice(0, LIST_MAX).join(', '), n: others.length - LIST_MAX }) : others.join(', ');
  return (
    <div className="flex flex-col gap-2">
      <Typography variant="subtitle2" component="h4">{t('make_rule')}</Typography>
      <Field
        id={`rule-${merchantId}`} label={t('pattern')} help={saved ? t('saved_help') : t('rule_help')} error={issue ? t(ISSUE[issue]) : ''}
        control={(f) => (
          <TextField {...f} value={pat} disabled={saved} fullWidth onChange={(e) => { setPat(e.target.value); setIssue(null); }}
            slotProps={{ htmlInput: { dir: 'ltr', maxLength: 80 } }} />
        )}
      />
      {others.length > 0 && <Notice body={t('also', { k: others.length, list })} />}
      <div><Button variant="contained" disabled={busy} onClick={() => void save()}>{t('rule_save')}</Button></div>
    </div>
  );
}

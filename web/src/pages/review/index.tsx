import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { GroupBlock } from '../../components/GroupBlock';
import { Money } from '../../components/Money';
import { PageHeader } from '../../components/PageHeader';
import { StateEmpty } from '../../components/StateEmpty';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { AskCategoryDialog } from '../../features/review/AskCategoryDialog';
import { BulkBar } from '../../features/review/BulkBar';
import { MissingSection } from '../../features/review/MissingSection';
import { UnreviewedSection } from '../../features/review/UnreviewedSection';
import { ReviewRow } from '../../features/review/ReviewRow';
import { useReviewPage } from '../../features/review/useReviewPage';
import { useDocumentTitle } from '../../i18n/useDocumentTitle';

export default function ReviewPage() {
  const p = useReviewPage();
  const { t, lang, rows } = p;
  useDocumentTitle(t('title'));

  const inbox = rows.length > 0 && (
    <>
      <Typography variant="body2" color="text.secondary" className="mb-3">{t('sub')}</Typography>
      {p.selected.size > 0 && (
        <BulkBar
          selected={p.selected.size} options={p.options} t={t} assignLabel={p.count('asg', p.selected.size)} busy={p.pending}
          onAssign={(c) => void p.run([...p.selected], c, undefined, 'first')} onClear={p.clearSelection}
        />
      )}
      <Card>
        <GroupBlock title={t('list')} meta={p.count('mc', rows.length)} totals={<Money amount={rows.reduce((n, r) => n + r.total_egp, 0)} lang={lang} />}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FormControlLabel
              label={t('sel_all')}
              control={<Checkbox checked={p.selected.size === rows.length} indeterminate={p.selected.size > 0 && p.selected.size < rows.length} onChange={(e) => p.toggleAll(e.target.checked)} />}
            />
            <Button onClick={() => p.setWalking([...rows])}>{t('ask')}</Button>
          </div>
          <div>
            {rows.map((r) => {
              const sg = p.suggestions.get(r.merchant_id);
              return (
                <ReviewRow
                  key={r.merchant_id} row={r} name={p.nameOf(r.merchant_id)} allIds={p.ids} t={t} lang={lang} options={p.options}
                  suggestion={sg} suggestionName={sg ? p.nameOf(sg.likeId) : ''} suggestedCategory={sg ? p.catName(sg.category_id) : ''} busy={p.pending}
                  checked={p.selected.has(r.merchant_id)} onCheck={(on) => p.toggle(r.merchant_id, on)}
                  onCharges={() => p.openCharges(r.merchant_id)} onAssign={(ids, c, rule) => p.run(ids, c, rule, 'row')}
                />
              );
            })}
          </div>
        </GroupBlock>
      </Card>
    </>
  );

  let body;
  if (p.loading) body = <StateLoading label={t('loading')} rows={3} />;
  else if (p.failed) body = <StateError title={t('err')} body={t('err_b')} retryLabel={t('retry')} onRetry={p.retry} />;
  else if (p.allClear) body = <StateEmpty icon={<AppIcon name="check" fontSize="large" />} title={t('empty')} body={t('empty_b')} />;
  else body = <><UnreviewedSection />{inbox}<MissingSection /></>;

  return (
    <>
      <PageHeader title={t('title')} />
      {body}
      {p.walking && (
        <AskCategoryDialog
          rows={p.walking} t={t} lang={lang} options={p.options} suggestions={p.suggestions} catName={p.catName} nameOf={p.nameOf}
          onAssign={(id, c) => p.run([id], c)} busy={p.pending} onClose={() => p.setWalking(null)}
        />
      )}
    </>
  );
}

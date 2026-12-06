import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { Combobox } from '../../components/Combobox';
import { Field } from '../../components/Field';
import { PageHeader } from '../../components/PageHeader';
import { StateEmpty } from '../../components/StateEmpty';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { MergeDialog } from '../../features/merchants/MergeDialog';
import { MerchantEditDialog } from '../../features/merchants/MerchantEditDialog';
import { MerchantRow } from '../../features/merchants/MerchantRow';
import { useMerchantsPage } from '../../features/merchants/useMerchantsPage';
import { useDocumentTitle } from '../../i18n/useDocumentTitle';
import { SORTS, asSort } from '../../services/merchantsCalc';
import type { PageProps } from '../../services/routes';

export default function MerchantsPage({ params }: PageProps) {
  const p = useMerchantsPage(params);
  const { t, lang } = p;
  useDocumentTitle(t('title'));
  const store = <AppIcon name="store" fontSize="large" />;

  let body;
  if (p.loading) body = <StateLoading label={t('loading')} rows={5} />;
  else if (p.failed) body = <StateError title={t('err')} body={t('err_b')} retryLabel={t('retry')} onRetry={p.retry} />;
  else if (p.empty) body = <StateEmpty icon={store} title={t('empty')} body={t('empty_b')} />;
  else {
    body = (
      <>
        <Typography variant="body2" color="text.secondary" className="mb-3">{t('hint')}</Typography>
        <div role="search" className="mb-4 grid gap-3 sm:grid-cols-[2fr_1fr]">
          <Field
            id="merchants-search" label={t('search')}
            control={(f) => (
              <TextField {...f} type="search" value={p.q} onChange={(e) => p.setQ(e.target.value)} placeholder={t('search')} fullWidth
                slotProps={{ htmlInput: { dir: 'auto', maxLength: 100, autoComplete: 'off' } }} />
            )}
          />
          <Combobox
            label={t('sort')} value={p.sort} onChange={(v) => p.setSort(asSort(v))} options={SORTS.map((s) => ({ value: s, label: t(s) }))}
            noOptionsText={t('noMatch')} clearText={t('clearList')} openText={t('open')} closeText={t('closeList')}
          />
        </div>
        {p.shown.length ? (
          <Card>
            {p.shown.map((m) => (
              <MerchantRow
                key={m.id} m={m} t={t} lang={lang} options={p.optionsFor(m)}
                onCategory={(c) => p.changeCategory(m, c)} onEdit={() => p.setEditing(m)} onMerge={() => m.id && p.merge.start(m.id)}
                onOpen={() => { location.hash = `#transactions?merchant=${encodeURIComponent(m.id ?? '')}`; }}
              />
            ))}
          </Card>
        ) : (
          <StateEmpty
            icon={store} title={t('none', { q: p.q.trim() })} body={t('none_b')}
            action={<Button variant="outlined" onClick={() => p.setQ('')}>{t('clear')}</Button>}
          />
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader title={t('title')} />
      {body}
      {p.editing && <MerchantEditDialog key={p.editing.id} merchant={p.editing} t={t} onClose={() => p.setEditing(null)} />}
      <MergeDialog flow={p.merge} t={t} lang={lang} />
    </>
  );
}

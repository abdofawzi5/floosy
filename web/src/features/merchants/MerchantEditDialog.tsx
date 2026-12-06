import { Ltr } from '../../components/Ltr';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { AppDialog } from '../../components/AppDialog';
import { Field } from '../../components/Field';
import { Notice } from '../../components/Notice';
import { Switch } from '../../components/Switch';
import type { Merchant } from '../../types/domain';
import type { MerchantsT } from './count';
import { useEditForm } from './useEditForm';

type Props = {
  merchant: Merchant;
  t: MerchantsT;
  onClose: () => void;
  /** Show the app-domain field. */
  withDomain?: boolean;
  /** Number of transactions to mention under the name. */
  txCount?: string;
  title?: string;
  doneText?: string;
};

/** The one merchant dialog: rename and "Can be a subscription", plus the app domain when the caller asks. Mount it only while open (it keys its form on the merchant). */
export function MerchantEditDialog({ merchant, t, onClose, withDomain = false, txCount, title, doneText }: Props) {
  const f = useEditForm(merchant, withDomain, t, onClose, doneText);
  return (
    <AppDialog
      open title={title ?? t('e_title')} closeLabel={t('close')} cancelLabel={t('cancel')} onClose={onClose}
      primary={{ label: t('e_save'), onClick: f.submit, disabled: f.busy }}
    >
      <form noValidate onSubmit={(e) => { e.preventDefault(); f.submit(); }} className="flex flex-col gap-4">
        <Field
          id="me-name" label={t('e_name')} help={t('e_name_h')} error={f.errors.name ? t('e_bad_name') : ''}
          control={(p) => (
            <TextField {...p} value={f.name} onChange={(e) => f.setName(e.target.value)} placeholder={merchant.id ?? ''} fullWidth
              slotProps={{ htmlInput: { maxLength: 400 } }} />
          )}
        />
        {txCount && <Typography variant="body2" color="text.secondary">{t('e_count', { n: txCount })}</Typography>}
        <Typography variant="body2">
          {t('bank')} <Ltr>{merchant.id}</Ltr>{' '}
          <Button size="small" onClick={f.reset}>{t('e_reset')}</Button>
        </Typography>
        {withDomain && (
          <>
            <Field
              id="me-dom" label={t('e_dom')} help={t('e_dom_h')} error={f.errors.domain ? t(f.errors.domain === 'bad_dom' ? 'e_bad_dom' : 'e_bad_dom_len') : ''}
              control={(p) => (
                <TextField {...p} value={f.domain} onChange={(e) => f.setDomain(e.target.value)} fullWidth
                  slotProps={{ htmlInput: { maxLength: 400, dir: 'ltr', inputMode: 'url', autoCapitalize: 'off', autoComplete: 'off', spellCheck: false } }} />
              )}
            />
            <Notice kind="info" body={t('e_logo')} />
          </>
        )}
        <Switch checked={f.canSub} label={t('e_sub')} onChange={f.setCanSub} />
        {f.failed && <Notice kind="err" body={t('fail')} />}
      </form>
    </AppDialog>
  );
}

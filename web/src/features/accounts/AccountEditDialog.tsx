import { Ltr } from '../../components/Ltr';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { AppDialog } from '../../components/AppDialog';
import { Field } from '../../components/Field';
import { Notice } from '../../components/Notice';
import { TagToggles } from '../../components/TagToggles';
import { accountsStrings } from '../../i18n/accounts';
import { useT } from '../../i18n/useT';
import { accountKind, mask } from '../../services/accountsCalc';
import { MAX_LABEL } from '../../services/accountEditCalc';
import { name as tagName, palVar } from '../../services/referenceHelpers';
import { useUiStore } from '../../stores/uiStore';
import type { AccountItem } from '../../services/accountsData';
import type { Tag } from '../../types/domain';
import { useAccountEdit } from './useAccountEdit';

type Props = { account: AccountItem; tags: readonly Tag[]; onClose: () => void };

/** Name and tags of one account, one Save. Mount it only while open: the draft starts from the account each time. */
export function AccountEditDialog({ account, tags, onClose }: Props) {
  const t = useT(accountsStrings);
  const lang = useUiStore((s) => s.lang);
  const edit = useAccountEdit(account, onClose);
  const kind = accountKind(account);
  const shown = tags.filter((g) => !g.disabled || edit.selected.has(g.id));
  const m = mask(account.id);
  return (
    <AppDialog
      open title={t('dTitle')} closeLabel={t('close')} cancelLabel={t('cancel')} onClose={onClose}
      primary={{ label: edit.saving ? t('saving') : t('save'), onClick: edit.save, disabled: edit.saving }}
    >
      <form className="flex flex-col gap-4" noValidate onSubmit={(e) => { e.preventDefault(); edit.save(); }}>
        <Field
          id="ae-name" label={t('name')} help={t('nameHelp')} error={edit.invalid ? t('eName') : ''}
          control={(p) => (
            <TextField
              {...p} value={edit.label} placeholder={edit.defaultName} autoFocus
              onChange={(e) => edit.setLabel(e.target.value)} error={p['aria-invalid']}
              slotProps={{ htmlInput: { 'aria-invalid': p['aria-invalid'], 'aria-describedby': p['aria-describedby'], maxLength: MAX_LABEL * 4 } }}
            />
          )}
        />
        <Button variant="text" type="button" onClick={edit.resetLabel} sx={{ alignSelf: 'flex-start', minHeight: 44 }}>{t('reset')}</Button>
        <section className="flex flex-col gap-2">
          <Typography variant="h6" component="h3">{t('tags')}</Typography>
          <Typography variant="body2" color="text.secondary">{t('tagsHelp')}</Typography>
          {shown.length ? (
            <TagToggles
              label={t('tags')} selected={edit.selected} onChange={edit.setSelected}
              tags={shown.map((g) => ({ id: g.id, name: tagName(g, lang), color: palVar(g.color, g.color_hex), disabledLabel: g.disabled ? t('disabled') : undefined }))}
            />
          ) : (
            <Typography variant="body2" color="text.secondary">{t('noTags')}</Typography>
          )}
          <Typography variant="body2" color="text.secondary">{t('applies', { n: account.tx_count ?? 0 })}</Typography>
        </section>
        <section className="flex flex-col gap-2">
          <Typography variant="body2" color="text.secondary">{t('facts')}</Typography>
          <Box component="dl" className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt>{t('bank')}</dt>
            <dd className="m-0">{kind === 'cash' ? t('cash') : account.bank}</dd>
            <dt>{t('type')}</dt>
            <dd className="m-0">{t(kind)}</dd>
            {kind !== 'cash' && <dt>{t('num')}</dt>}
            {kind !== 'cash' && <dd className="m-0">{m ? <Ltr>{m}</Ltr> : t('none')}</dd>}
          </Box>
        </section>
        {edit.failed && <Notice kind="err" body={t('fail')} />}
      </form>
    </AppDialog>
  );
}

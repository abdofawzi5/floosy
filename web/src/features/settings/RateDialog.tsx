import { useState } from 'react';
import TextField from '@mui/material/TextField';
import { AppDialog } from '../../components/AppDialog';
import { Field } from '../../components/Field';
import { settingsStrings } from '../../i18n/settings';
import { useT } from '../../i18n/useT';
import { monthLabel } from '../../services/format';
import { fmtRate, parseRate } from '../../services/settingsCalc';
import { useUiStore } from '../../stores/uiStore';
import { useSaveRate } from './useSettingsMutations';

export interface RateTarget {
  month: string;
  /** The month's own saved rate, null when there is none to edit. */
  current: number | null;
  exists: boolean;
}

/** Add or edit the USD rate of one month. Mount it with a `key` per target so the text starts fresh. */
export function RateDialog({ target, onClose }: { target: RateTarget; onClose: () => void }) {
  const t = useT(settingsStrings);
  const lang = useUiStore((s) => s.lang);
  const save = useSaveRate();
  const [text, setText] = useState(target.current != null ? fmtRate(target.current) : '');
  const [invalid, setInvalid] = useState(false);

  const submit = () => {
    const rate = parseRate(text);
    setInvalid(rate === null);
    if (rate !== null) save.mutate({ month: target.month, rate, exists: target.exists }, { onSuccess: onClose });
  };
  const error = invalid ? t('rateBad') : save.isError ? t('saveFail') : '';
  return (
    <AppDialog open title={t('rateTitle', { m: monthLabel(target.month, lang) })} closeLabel={t('close')} cancelLabel={t('cancel')}
      onClose={onClose} primary={{ label: t('save'), onClick: submit, disabled: save.isPending }}>
      <Field id="rate-in" label={t('rateLabel')} help={t('rateExample')} error={error}
        control={(props) => (
          <TextField {...props} value={text} placeholder="49.50" autoComplete="off" autoFocus error={error !== ''}
            onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
            slotProps={{ htmlInput: { inputMode: 'decimal', dir: 'ltr', 'aria-invalid': props['aria-invalid'], 'aria-describedby': props['aria-describedby'] } }} />
        )} />
    </AppDialog>
  );
}

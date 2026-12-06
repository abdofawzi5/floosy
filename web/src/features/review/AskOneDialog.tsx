import { useState } from 'react';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { AppDialog } from '../../components/AppDialog';
import { Field } from '../../components/Field';
import { Notice } from '../../components/Notice';
import { Segmented } from '../../components/Segmented';
import type { AskView } from '../../services/reviewMissingView';
import type { ReviewT } from './shared';

type Props = {
  view: AskView;
  t: ReviewT;
  /** Saves the answer. Resolves with an error text to show, or '' when it worked (the caller then moves on). */
  onSave: (value: string) => Promise<string>;
  /** Moves on without saving. Absent: no Skip button. */
  onSkip?: () => void;
  onClose: () => void;
};

/** Asks one question: a text box (website, rate), a choice, or just yes. Mount with a `key` per item so the answer starts empty. */
export function AskOneDialog({ view, t, onSave, onSkip, onClose }: Props) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const e = await onSave(value);
    setBusy(false);
    setError(e);
  };
  const edit = (v: string) => { setValue(v); setError(''); };
  const typed = view.control === 'domain' || view.control === 'rate';
  return (
    <AppDialog
      open title={view.question} closeLabel={t('close')} cancelLabel={t('close')} onClose={onClose}
      lead={onSkip ? { label: t('skip'), onClick: onSkip, danger: false, disabled: busy } : undefined}
      primary={{ label: view.saveLabel, onClick: () => void save(), disabled: busy }}
    >
      <form className="flex flex-col gap-3" noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) void save(); }}>
        {view.progress && <Typography variant="body2" color="text.secondary">{view.progress}</Typography>}
        {typed && (
          <Field
            id="ask-one" label={view.label ?? ''} help={view.hint} error={error}
            control={(p) => (
              <TextField
                {...p} value={value} onChange={(e) => edit(e.target.value)} fullWidth autoFocus
                slotProps={{ htmlInput: view.control === 'domain'
                  ? { dir: 'ltr', inputMode: 'url', autoCapitalize: 'off', autoComplete: 'off', spellCheck: false, maxLength: 400 }
                  : { dir: 'ltr', inputMode: 'decimal' } }}
              />
            )}
          />
        )}
        {view.control === 'choice' && (
          <>
            <Typography variant="body2" color="text.secondary">{view.hint}</Typography>
            <Segmented label={view.label ?? ''} items={view.options ?? []} value={value} onChange={edit} />
            {error && <Typography role="alert" variant="caption" color="error">{error}</Typography>}
          </>
        )}
        {view.control === 'yesno' && (
          <>
            <Typography variant="body2" color="text.secondary">{view.hint}</Typography>
            {error && <Notice kind="err" body={error} />}
          </>
        )}
      </form>
    </AppDialog>
  );
}

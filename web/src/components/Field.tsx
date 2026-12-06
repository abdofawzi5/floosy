import type { ReactNode } from 'react';
import FormHelperText from '@mui/material/FormHelperText';
import InputLabel from '@mui/material/InputLabel';

export interface FieldControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

interface Props {
  id: string;
  label: string;
  /** Renders the control; spread the props onto it so label and messages are tied to it. */
  control: (props: FieldControlProps) => ReactNode;
  help?: string;
  /** "Bank said: …" row with its Reset button, built by the caller. */
  bankSaid?: ReactNode;
  /** Error text; empty or missing means valid. */
  error?: string;
  /** The control is a group (e.g. Segmented), not one input: the label is plain text, not a `for` link. */
  group?: boolean;
}

/** The one labelled field: visible label, help, "Bank said" slot and error, tied with aria-describedby. */
export function Field({ id, label, control, help, bankSaid, error, group }: Props) {
  const ids = [help && `${id}-h`, bankSaid && `${id}-bs`, error && `${id}-e`].filter(Boolean).join(' ');
  return (
    <div className="flex flex-col gap-1">
      <InputLabel {...(group ? { component: 'span' } : { htmlFor: id })} shrink={false} sx={{ position: 'static', transform: 'none' }}>
        {label}
      </InputLabel>
      {control({ id, 'aria-invalid': !!error, 'aria-describedby': ids || undefined })}
      {help && <FormHelperText id={`${id}-h`}>{help}</FormHelperText>}
      {bankSaid && <div id={`${id}-bs`}>{bankSaid}</div>}
      {error && (
        <FormHelperText id={`${id}-e`} error role="alert">
          {error}
        </FormHelperText>
      )}
    </div>
  );
}

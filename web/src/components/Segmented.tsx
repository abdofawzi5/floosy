import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

export interface SegmentedItem<T extends string> {
  value: T;
  label: string;
  /** Language of the label when it differs from the page (e.g. a language picker). */
  lang?: string;
  disabled?: boolean;
}

export interface SegmentedProps<T extends string> {
  items: readonly SegmentedItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Accessible name of the group. */
  label: string;
  /** Ties an error or help message to the group. */
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

export function Segmented<T extends string>({ items, value, onChange, label, 'aria-describedby': describedBy, 'aria-invalid': invalid }: SegmentedProps<T>) {
  return (
    <ToggleButtonGroup exclusive aria-label={label} aria-describedby={describedBy} aria-invalid={invalid} value={value} onChange={(_event, next: T | null) => { if (next !== null) onChange(next); }}>
      {items.map((item) => (
        <ToggleButton key={item.value} value={item.value} lang={item.lang} disabled={item.disabled}>
          {item.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

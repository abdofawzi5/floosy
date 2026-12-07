import type { Key, ReactNode } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import { filterOptions, type Option } from '../services/textSearch';
import { Avatar } from './Avatar';
import { Chip } from './Chip';

/** `label` is already translated by the caller. Logo/icon/colour draw an Avatar before the label. */
export type ComboOption = Pick<Option, 'value' | 'label' | 'disabled'> & {
  /** Muted text after the label. */
  sub?: string;
  /** data: URI; null draws the first letter. Leave undefined for no logo. */
  logo?: string | null;
  /** Stored icon name, shown on `color`. */
  icon?: string;
  /** Hex colour behind the icon or letter. */
  color?: string;
  /** Small chip after the label. */
  chip?: string;
  /** Text of the chip shown on a disabled option. */
  unavailText?: string;
  /** Drawn last after a divider in primary colour, and never hidden by the search text (e.g. "+ New"). */
  pinned?: boolean;
};

const hasAvatar = (o: ComboOption) => o.logo !== undefined || o.icon != null || o.color != null;
const lead = (o: ComboOption) =>
  hasAvatar(o) ? <Avatar name="" linkLogo={o.logo} icon={o.icon} color={o.color} size={28} /> : null;

type Common = {
  label: string;
  options: ComboOption[];
  placeholder?: string;
  /** Options above this count get a typing field; at or below it the field is a plain select. */
  searchMin?: number;
  /** Compact row trigger: `label` is the accessible name only. */
  chip?: boolean;
  /** Greys the control and blocks changes. */
  disabled?: boolean;
  noOptionsText: string;
  clearText: string;
  openText: string;
  closeText: string;
};
type Single = Common & { multiple?: false; value: string | null; onChange: (value: string | null) => void };
type Multi = Common & { multiple: true; value: string[]; onChange: (value: string[]) => void };
export type ComboboxProps = Single | Multi;

const filter = (opts: ComboOption[], { inputValue }: { inputValue: string }) =>
  [...filterOptions(opts.filter((o) => !o.pinned), inputValue), ...opts.filter((o) => o.pinned)];

export function Combobox(props: ComboboxProps) {
  const { label, options: given, placeholder, searchMin = 7, chip = false, disabled, noOptionsText, clearText, openText, closeText } = props;
  // Pinned options go last; they do not count towards the search threshold.
  const options = [...given.filter((o) => !o.pinned), ...given.filter((o) => o.pinned)];
  const plain = given.filter((o) => !o.pinned).length;
  const text = (o: ComboOption) => o.label ?? '';
  const common = {
    disabled, options, filterOptions: filter, getOptionLabel: text, getOptionDisabled: (o: ComboOption) => Boolean(o.disabled),
    getOptionValue: (o: ComboOption) => o.value,
    noOptionsText, clearText, openText, closeText, size: chip ? ('small' as const) : ('medium' as const), fullWidth: true,
    renderOption: (p: React.HTMLAttributes<HTMLLIElement> & { key: Key }, o: ComboOption) => {
      const { key, ...rest } = p;
      return (
        <Box component="li" key={key} {...rest} className={`${rest.className ?? ''} gap-2`}
          sx={o.pinned ? { color: 'primary.main', borderTop: 1, borderColor: 'divider' } : undefined}>
          {lead(o)}
          <span className="flex-1">{text(o)}</span>
          {o.sub && <Box component="span" sx={{ color: 'text.secondary' }}>{o.sub}</Box>}
          {o.chip && <Chip label={o.chip} />}
          {o.disabled && o.unavailText && <Chip label={o.unavailText} />}
        </Box>
      );
    },
  };
  const field = (lead: ReactNode) => (params: React.ComponentProps<typeof TextField>) => (
    <TextField
      {...params}
      label={chip ? undefined : label}
      placeholder={placeholder}
      slotProps={{
        ...params.slotProps,
        htmlInput: { ...params.slotProps?.htmlInput, 'aria-label': label, readOnly: plain <= searchMin },
        input: { ...params.slotProps?.input, startAdornment: lead ? <InputAdornment position="start">{lead}</InputAdornment> : undefined },
      }}
    />
  );

  if (props.multiple) {
    const { value } = props;
    return (
      <Autocomplete<ComboOption, true, false, false, 'div', string>
        {...common}
        multiple
        disableCloseOnSelect
        value={value}
        onChange={(_, next) => props.onChange(next)}
        renderInput={(params) => <TextField {...params} label={chip ? undefined : label} placeholder={value.length ? undefined : placeholder}
          slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, 'aria-label': label, readOnly: plain <= searchMin } }} />}
      />
    );
  }
  const value = props.value ?? undefined;
  return (
    <Autocomplete<ComboOption, false, true, false, 'div', string>
      {...common}
      disableClearable
      value={value}
      onChange={(_, next) => props.onChange(next)}
      renderInput={(params) => field((() => { const sel = options.find((o) => o.value === value); return sel ? lead(sel) : null; })())(params)}
    />
  );
}

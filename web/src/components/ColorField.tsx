import { useState } from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import type { ColorFieldKey } from '../i18n/pickers';
import { isHex } from '../services/color';
import { DEFAULT_HEX, hexWarnings, samePreset, type OtherColor } from '../services/colorFieldCalc';
import { AppIcon } from './AppIcon';

export type ColorValue = { color: number; hex: string | null };

export type ColorFieldProps = {
  /** Unique id prefix (several fields can share a page). */
  name: string;
  /** Preset index (kept as the fallback while custom) and the custom colour, uppercase #RRGGBB, or null. */
  value: ColorValue;
  /** Called with a valid colour only; invalid typing keeps the last valid one. */
  onChange: (value: ColorValue) => void;
  /** Every other item: used for "also used by" and "very close to" hints. */
  others?: OtherColor[];
  /** Text lookup (the `useT(colorFieldStrings)` result): legend, custom, hex, hexHelp, hexError, pale, dark, close, also, curated, p0..p9. */
  t: (key: ColorFieldKey, vars?: Record<string, string | number>) => string;
  /** Tells the form whether the typed hex is usable (false blocks saving). */
  onValidChange?: (valid: boolean) => void;
};

const PRESET_KEYS = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9'] as const;
const CUSTOM = 'custom';
const SIZE = 44;

export function ColorField({ name, value, onChange, others = [], t, onValidChange }: ColorFieldProps) {
  const theme = useTheme();
  const rtl = theme.direction === 'rtl';
  const custom = value.hex !== null;
  const [text, setText] = useState(value.hex ?? DEFAULT_HEX);
  const valid = !custom || isHex(text.trim());
  const joiner = rtl ? '، ' : ', ';
  const lastValid = value.hex ?? (isHex(text.trim()) ? text.trim().toUpperCase() : DEFAULT_HEX);

  const setHex = (raw: string) => {
    setText(raw);
    const ok = isHex(raw.trim());
    onValidChange?.(ok);
    if (ok) onChange({ color: value.color, hex: raw.trim().toUpperCase() });
  };
  const choose = (v: string) => {
    if (v === CUSTOM) onChange({ color: value.color, hex: lastValid });
    else {
      onValidChange?.(true);
      onChange({ color: Number(v), hex: null });
    }
  };

  const same = custom ? [] : samePreset(value.color, others);
  const notes = custom && valid ? hexWarnings(lastValid, others) : null;
  const swatch = (bg: string, check: boolean) => (
    <Box
      aria-hidden
      className="flex items-center justify-center rounded-full"
      sx={{ width: SIZE - 8, height: SIZE - 8, bgcolor: bg, color: 'common.white', border: 2, borderColor: check ? 'text.primary' : 'transparent', outline: check ? `2px solid ${theme.vars?.palette.background.paper}` : 'none', outlineOffset: '-4px' }}
    >
      {check && <AppIcon name="check" fontSize="small" />}
    </Box>
  );
  const radio = (v: string, label: string, bg: string) => (
    <Radio
      key={v}
      value={v}
      icon={swatch(bg, false)}
      checkedIcon={swatch(bg, true)}
      slotProps={{ input: { 'aria-label': label } }}
      sx={{ width: SIZE, height: SIZE, p: 0 }}
    />
  );

  return (
    <FormControl component="fieldset" className="w-full" data-cf={name}>
      <FormLabel component="legend">{t('legend')}</FormLabel>
      <RadioGroup row value={custom ? CUSTOM : String(value.color)} onChange={(_, v) => choose(v)} className="gap-1">
        {PRESET_KEYS.map((k, i) => radio(String(i), t(k), theme.palette.chart[i] ?? 'currentColor'))}
        {radio(CUSTOM, t('custom'), 'transparent')}
      </RadioGroup>
      {custom && (
        <Box className="mt-3 flex items-start gap-3">
          <TextField
            id={`${name}-pick`}
            type="color"
            label={t('custom')}
            value={lastValid.toLowerCase()}
            onChange={(e) => setHex(e.target.value)}
            sx={{ width: 88 }}
          />
          <TextField
            id={`${name}-hex`}
            className="grow"
            label={t('hex')}
            value={text}
            onChange={(e) => setHex(e.target.value)}
            error={!valid}
            helperText={valid ? t('hexHelp') : t('hexError')}
            slotProps={{ htmlInput: { dir: 'ltr', lang: 'en', maxLength: 7, autoComplete: 'off', spellCheck: false, placeholder: DEFAULT_HEX } }}
          />
        </Box>
      )}
      <Box role="status" className="mt-1 flex flex-col gap-1">
        {notes?.codes.map((c) => (
          <Typography key={c} variant="body2" color="warning.main" className="flex items-center gap-1">
            <AppIcon name="triangle-exclamation-point" fontSize="small" />
            <span>{c === 'close' ? t('close', { n: notes.close.join(joiner) }) : t(c)}</span>
          </Typography>
        ))}
        {same.length > 0 && <FormHelperText>{t('also', { n: same.join(joiner) })}</FormHelperText>}
      </Box>
      <FormHelperText>{t('curated')}</FormHelperText>
    </FormControl>
  );
}

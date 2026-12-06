import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import type { IconPickerKey } from '../i18n/pickers';
import { libName, loadIconLib, type IconLib } from '../services/iconLib';
import { browseIcons, nextIndex, searchIcons } from '../services/iconSearch';
import { AppDialog } from './AppDialog';
import { AppIcon } from './AppIcon';

export type IconPickerProps = {
  open: boolean;
  /** Stored icon name now (selected when the dialog opens). */
  current: string | null;
  /** Called with the stored icon name when the user confirms. */
  onPick: (name: string) => void;
  onClose: () => void;
  /** Shown first and searched before the library loads: stored name plus its display label. */
  suggested: readonly { value: string; label: string }[];
  /** Text lookup (the `useT(iconPickerStrings)` result). */
  t: (key: IconPickerKey, vars?: Record<string, string | number>) => string;
  /** Close and Cancel texts of the dialog. */
  closeLabel: string;
  cancelLabel: string;
};

const BROWSE = 96;
const MAX = 120;
const CELL = 48;

type Status = 'loading' | 'ready' | 'error';

/** Mounted only while open, so each opening starts with a fresh search and the current icon selected. */
export const IconPicker = (props: IconPickerProps) => (props.open ? <IconPickerBody {...props} /> : null);

function IconPickerBody({ open, current, onPick, onClose, suggested, t, closeLabel, cancelLabel }: IconPickerProps) {
  const rtl = useTheme().direction === 'rtl';
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(current);
  const [lib, setLib] = useState<IconLib | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [active, setActive] = useState<string | null>(null);
  const body = useRef<HTMLDivElement>(null);

  const load = () => {
    setStatus('loading');
    loadIconLib().then((l) => { setLib(l); setStatus('ready'); }, () => setStatus('error'));
  };
  useEffect(() => {
    loadIconLib().then((l) => { setLib(l); setStatus('ready'); }, () => setStatus('error'));
  }, []);

  const q = query.trim();
  const names = suggested.map((s) => s.value);
  const label = (v: string) => suggested.find((s) => s.value === v)?.label ?? libName(v) ?? v;
  const sugMatches = names.filter((k) => !q || [k, libName(k) ?? '', label(k)].some((s) => s.toLowerCase().includes(q.toLowerCase())));
  const results = q ? (lib ? searchIcons(lib, q, MAX) : sugMatches) : [];
  const sections: { title: string; values: string[]; note?: string }[] = q
    ? results.length ? [{ title: t('results'), values: results }] : []
    : [
        { title: t('suggested'), values: names },
        ...(lib ? (() => { const rest = browseIcons(lib, names); return [{ title: t('all'), values: rest.slice(0, BROWSE), note: rest.length > BROWSE ? t('more') : undefined }]; })() : []),
      ];
  const total = sections.reduce((n, s) => n + s.values.length, 0);
  const count = q ? t('countQuery', { n: results.length, q }) : status === 'ready' && lib ? t('countAll', { n: total }) : status === 'loading' ? t('loading') : '';
  const selectedName = picked ? label(picked) : '—';
  // Roving tabindex: the active cell, else the selected one, else the first.
  const first = sections[0]?.values[0];
  const tabbable = [active, picked].find((v) => v && sections.some((s) => s.values.includes(v))) ?? first;

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const cells = [...(body.current?.querySelectorAll<HTMLElement>('[data-icon]') ?? [])];
    const i = cells.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const grid = document.activeElement?.parentElement;
    const cols = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 1;
    const j = nextIndex(i, e.key, cells.length, cols, rtl);
    if (j < 0) return;
    e.preventDefault();
    cells[j]?.focus();
  };

  const cell = (v: string) => {
    const on = libName(v) === libName(picked);
    return (
      <ButtonBase
        key={v}
        role="option"
        aria-selected={on}
        aria-label={label(v)}
        title={label(v)}
        data-icon={v}
        tabIndex={v === tabbable ? 0 : -1}
        onClick={() => { setPicked(v); setActive(v); }}
        onFocus={() => setActive(v)}
        className="relative rounded-lg"
        sx={{ minWidth: 44, minHeight: 44, height: CELL, border: 1, borderColor: on ? 'primary.main' : 'divider', bgcolor: on ? 'primary.light' : 'background.paper', color: on ? 'primary.main' : 'text.primary', '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 } }}
      >
        <AppIcon name={v} />
        {on && <Box className="absolute end-0.5 top-0.5 flex"><AppIcon name="check" fontSize="small" /></Box>}
      </ButtonBase>
    );
  };
  const retry = <Button variant="outlined" onClick={load}>{t('retry')}</Button>;
  const failed = status === 'error' && (
    <Box role="alert" className="flex items-center justify-between gap-2"><Typography color="error">{t('fail')}</Typography>{retry}</Box>
  );

  return (
    <AppDialog open={open} title={t('title')} closeLabel={closeLabel} cancelLabel={cancelLabel} onClose={onClose} primary={{ label: t('select'), onClick: () => picked && onPick(picked), disabled: !picked }}>
      <TextField
        type="search"
        fullWidth
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.preventDefault(); // inside a form: Enter must not submit
          if (e.key === 'ArrowDown') { const c = body.current?.querySelector<HTMLElement>('[tabindex="0"]'); if (c) { e.preventDefault(); c.focus(); } }
        }}
        label={t('search')}
        helperText={t('help')}
        autoFocus
        slotProps={{
          htmlInput: { autoComplete: 'off' },
          input: { endAdornment: query ? <InputAdornment position="end"><IconButton aria-label={t('clear')} edge="end" onClick={() => setQuery('')}><AppIcon name="x" /></IconButton></InputAdornment> : undefined },
        }}
      />
      <Typography variant="body2" color="text.secondary" role="status" className="mt-2">{count}</Typography>
      <Box ref={body} onKeyDown={onGridKey} className="mt-2 flex flex-col gap-3">
        {sections.map((s) => (
          <Box key={s.title} component="section">
            <Typography variant="h3" component="h3">{s.title}</Typography>
            <Box role="listbox" aria-label={s.title} className="mt-2 grid gap-2" sx={{ gridTemplateColumns: `repeat(auto-fill, minmax(${CELL}px, 1fr))` }}>{s.values.map(cell)}</Box>
            {s.note && <Typography variant="body2" color="text.secondary" className="mt-2">{s.note}</Typography>}
          </Box>
        ))}
        {!q && status === 'loading' && (
          <Box className="grid gap-2" sx={{ gridTemplateColumns: `repeat(auto-fill, minmax(${CELL}px, 1fr))` }} aria-hidden>
            {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} variant="rounded" height={CELL} />)}
          </Box>
        )}
        {q && !results.length && (
          <Box className="flex flex-col items-start gap-2">
            <Typography variant="h3" component="h3">{t('none')}</Typography>
            <Typography color="text.secondary">{t('noneHelp')}</Typography>
            <Button variant="outlined" onClick={() => setQuery('')}>{t('clear')}</Button>
          </Box>
        )}
        {q && status === 'loading' && <Typography variant="body2" color="text.secondary">{t('partial')}</Typography>}
        {failed}
      </Box>
      <Typography variant="body2" color="text.secondary" className="mt-3">{t('selected', { n: selectedName })}</Typography>
    </AppDialog>
  );
}

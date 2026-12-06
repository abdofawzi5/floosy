import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import { AppIcon } from './AppIcon';

interface Props {
  /** Visible name of the other language, written in that language. */
  langLabel: string;
  /** BCP 47 tag of langLabel. */
  langTag: string;
  onLang: () => void;
  dark: boolean;
  /** Accessible name of the theme button ("Switch to light theme" when dark). */
  themeLabel: string;
  onTheme: () => void;
  /** Accessible name of the group. */
  label: string;
}

/** The one language + light/dark switch pair. */
export function PrefButtons({ langLabel, langTag, onLang, dark, themeLabel, onTheme, label }: Props) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-2">
      <Button onClick={onLang} lang={langTag} startIcon={<AppIcon name="globe" />}>{langLabel}</Button>
      <IconButton onClick={onTheme} aria-label={themeLabel}><AppIcon name={dark ? 'sun' : 'moon'} /></IconButton>
    </div>
  );
}

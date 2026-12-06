import { PrefButtons } from '../../components/PrefButtons';
import { prefStrings } from '../../i18n/prefs';
import { useT } from '../../i18n/useT';
import { usePrefToggles } from './usePrefToggles';

/** Language and theme switches wired to the UI store. */
export function PrefToggles() {
  const t = useT(prefStrings);
  const { dark, toggleLang, toggleTheme } = usePrefToggles();
  return (
    <PrefButtons
      label={t('group')} langLabel={t('langBtn')} langTag={t('langTag')} onLang={toggleLang}
      dark={dark} themeLabel={t(dark ? 'toLight' : 'toDark')} onTheme={toggleTheme}
    />
  );
}

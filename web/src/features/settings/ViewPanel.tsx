import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { Combobox } from '../../components/Combobox';
import { Notice } from '../../components/Notice';
import { Segmented } from '../../components/Segmented';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { settingsStrings } from '../../i18n/settings';
import { useT } from '../../i18n/useT';
import { defaultCurrency } from '../../services/referenceHelpers';
import { useSettings } from '../reference/hooks';
import { useAppearance } from './useAppearance';
import { useDefaultCurrency } from './useSettingsMutations';

/** Settings > View: language, theme, default currency. */
export function ViewPanel() {
  const t = useT(settingsStrings);
  const { lang, setLang, mode, setTheme } = useAppearance();
  const settings = useSettings();
  const save = useDefaultCurrency();

  const appearance = (
    <Card title={t('look')}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{t('lang')}</span>
          <Segmented label={t('lang')} value={lang} onChange={setLang}
            items={[{ value: 'en', label: 'English', lang: 'en' }, { value: 'ar', label: 'العربية', lang: 'ar' }]} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{t('theme')}</span>
          <Segmented label={t('theme')} value={mode} onChange={setTheme}
            items={[{ value: 'light', label: t('light') }, { value: 'dark', label: t('dark') }]} />
        </div>
      </div>
    </Card>
  );

  if (settings.isPending) return <>{appearance}<StateLoading label={t('loading')} rows={2} /></>;
  if (settings.isError) {
    return <>{appearance}<StateError title={t('errTitle')} body={t('errBody')} retryLabel={t('retry')} onRetry={() => void settings.refetch()} /></>;
  }
  const current = defaultCurrency(settings.data);
  // usd_view off: USD cannot be picked (a saved USD default stays selected until the flag is switched off, which resets it).
  const usdOff = settings.data != null && !settings.data.flags.usd_view;
  return (
    <div className="flex flex-col gap-4">
      {appearance}
      <Card title={t('curTitle')}>
        <div className="flex flex-col gap-2">
          <Combobox
            label={t('curLabel')} searchMin={99} value={current} onChange={(v) => { if (v && v !== current) save.mutate(v); }}
            options={[{ value: 'EGP', label: t('egp') }, { value: 'USD', label: t('usd'), disabled: usdOff }]}
            noOptionsText={t('noOptions')} clearText={t('clear')} openText={t('open')} closeText={t('close')}
          />
          <Typography variant="body2" color="text.secondary">{t('curHelp')}</Typography>
          {usdOff && <Notice kind="info" body={t('usdOff')} actions={<Link href="#settings?tab=features">{t('usdLink')}</Link>} />}
        </div>
      </Card>
    </div>
  );
}

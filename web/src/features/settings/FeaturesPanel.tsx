import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { Notice } from '../../components/Notice';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { Switch } from '../../components/Switch';
import { settingsStrings } from '../../i18n/settings';
import { translate, useT } from '../../i18n/useT';
import { FLAG_KEYS } from '../../services/flags';
import { useUiStore } from '../../stores/uiStore';
import { useSettings } from '../reference/hooks';
import { useFlagToggle } from './useSettingsMutations';

/** Settings > Features: one switch per flag. */
export function FeaturesPanel() {
  const t = useT(settingsStrings);
  const lang = useUiStore((s) => s.lang);
  const other = lang === 'ar' ? 'en' : 'ar';
  const settings = useSettings();
  const toggle = useFlagToggle();

  if (settings.isPending) return <StateLoading label={t('loading')} />;
  if (settings.isError) return <StateError title={t('errTitle')} body={t('errBody')} retryLabel={t('retry')} onRetry={() => void settings.refetch()} />;
  if (!settings.data) return <Card title={t('featTitle')}><Notice kind="info" title={t('featLater')} body={t('featLaterBody')} /></Card>;
  const { flags } = settings.data;
  const failed = toggle.isError ? toggle.variables : undefined;

  return (
    <Card title={t('featTitle')}>
      <Typography variant="body2" color="text.secondary" className="mb-2">{t('featHelp')}</Typography>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {FLAG_KEYS.map((key) => (
          <li key={key} className="flex flex-col gap-1">
            <Switch label={t(`flag_${key}`)} checked={flags[key] === true} disabled={toggle.isPending && toggle.variables.key === key}
              onChange={(next) => toggle.mutate({ key, next })} />
            <Typography variant="body2" color="text.secondary">{t(`flagd_${key}`)}</Typography>
            <Typography variant="body2" color="text.secondary" lang={other}>{translate(settingsStrings, other, `flag_${key}`)}</Typography>
            {failed?.key === key && (
              <Notice kind="err" body={t('flagFail', { n: t(`flag_${key}`), s: t(flags[key] === true ? 'on' : 'off') })}
                actions={<Button variant="outlined" sx={{ minHeight: 44 }} onClick={() => toggle.mutate(failed)}>{t('retry')}</Button>} />
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

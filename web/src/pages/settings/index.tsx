import { PageHeader } from '../../components/PageHeader';
import { Tabs } from '../../components/Tabs';
import { settingsStrings } from '../../i18n/settings';
import { useT } from '../../i18n/useT';
import { settingsTabs } from '../../features/settings/tabRegistry';
import { useSettingsTab } from '../../features/settings/useSettingsTab';
import type { PageProps } from '../../services/routes';
import { useUiStore } from '../../stores/uiStore';

export default function SettingsPage({ params }: PageProps) {
  const t = useT(settingsStrings);
  const lang = useUiStore((s) => s.lang);
  const { active, select } = useSettingsTab(params);
  const Panel = active?.Panel;
  return (
    <>
      <PageHeader title={t('title')} />
      <Tabs label={t('tabsLabel')} active={active?.id ?? ''} onChange={select} items={settingsTabs.map((x) => ({ id: x.id, label: x.label[lang] }))} />
      <div className="mt-4" role="tabpanel" id={`panel-${active?.id}`} aria-labelledby={`tab-${active?.id}`}>{Panel && <Panel />}</div>
    </>
  );
}

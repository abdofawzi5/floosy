import type { RouteParams } from '../../services/routes';
import { settingsTabs } from './tabRegistry';

/** The active tab comes from the hash (#settings?tab=rates); an unknown or missing id falls back to the first tab. */
export function useSettingsTab(params: RouteParams) {
  const active = settingsTabs.find((t) => t.id === params.tab) ?? settingsTabs[0];
  return { active, select: (id: string) => { location.hash = `#settings?tab=${id}`; } };
}

import type { ComponentType } from 'react';
import type { Lang } from '../../services/uiPrefs';

/**
 * One Settings tab. To add a tab, create `src/features/settings/tabs/<id>.tab.tsx` that default-exports a SettingsTab.
 * It is picked up here by the glob below: no other file needs editing. `order` sorts the tabs
 * (view 10, categories 20, tags 30, rates 40, features 50).
 */
export interface SettingsTab {
  id: string;
  order: number;
  label: Record<Lang, string>;
  Panel: ComponentType;
}

const modules = import.meta.glob<{ default: SettingsTab }>('./tabs/*.tab.tsx', { eager: true });

export const settingsTabs: readonly SettingsTab[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.order - b.order);

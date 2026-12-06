import type { SettingsTab } from '../tabRegistry';
import { FeaturesPanel } from '../FeaturesPanel';

const tab: SettingsTab = { id: 'features', order: 50, label: { en: 'Features', ar: 'الميزات' }, Panel: FeaturesPanel };
export default tab;

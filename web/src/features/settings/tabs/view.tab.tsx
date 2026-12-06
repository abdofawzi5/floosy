import type { SettingsTab } from '../tabRegistry';
import { ViewPanel } from '../ViewPanel';

const tab: SettingsTab = { id: 'view', order: 10, label: { en: 'View', ar: 'العرض' }, Panel: ViewPanel };
export default tab;

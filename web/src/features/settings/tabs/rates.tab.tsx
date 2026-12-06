import type { SettingsTab } from '../tabRegistry';
import { RatesPanel } from '../RatesPanel';

const tab: SettingsTab = { id: 'rates', order: 40, label: { en: 'Rates', ar: 'الأسعار' }, Panel: RatesPanel };
export default tab;

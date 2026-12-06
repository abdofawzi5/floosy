import type { SettingsTab } from '../tabRegistry';
import { CategoriesPanel } from '../categories/CategoriesPanel';

const tab: SettingsTab = { id: 'categories', order: 20, label: { en: 'Categories', ar: 'التصنيفات' }, Panel: CategoriesPanel };
export default tab;

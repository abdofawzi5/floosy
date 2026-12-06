import type { SettingsTab } from '../tabRegistry';
import { TagsPanel } from '../tags/TagsPanel';

const tab: SettingsTab = { id: 'tags', order: 30, label: { en: 'Tags', ar: 'الوسوم' }, Panel: TagsPanel };
export default tab;

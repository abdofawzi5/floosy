// Icons come from the SVG sprite in index.html (constant markup, no data in it). Returns a new SVG node each call.
import { ico } from './dom.js';

export const CATEGORY_ICONS = ['utensils', 'cart', 'car', 'zap', 'heart', 'bag', 'sub', 'terminal', 'calendar', 'gift', 'home', 'plane', 'book', 'coffee', 'phone', 'card'];
export const UI_ICONS = ['over', 'list', 'review', 'sub', 'plus', 'sun', 'moon', 'chev', 'x', 'check', 'trash', 'edit', 'cash', 'card', 'down', 'up', 'usd', 'info', 'warn', 'out', 'logout', 'globe', 'sparkle', 'sliders'];

export const icon = (name, cls = '') => ico(name, cls);
export const tagIcon = () => ico('tag');
export const inheritedIcon = () => ico('inherit');
// Unknown or missing icon key falls back to the tag icon.
export const categoryIcon = key => ico(CATEGORY_ICONS.includes(key) ? key : 'tag');

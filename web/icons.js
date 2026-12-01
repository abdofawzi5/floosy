// Built-in icons come from the SVG sprite in index.html (constant markup, no data in it). Returns a new SVG node each call.
// Other Lucide names are drawn from the lazy library with createElementNS only (allowlisted elements and attributes).
import { ico } from './dom.js';
import { loadLibrary, libName } from './icon-lib.js';

export const CATEGORY_ICONS = ['utensils', 'cart', 'car', 'zap', 'heart', 'bag', 'sub', 'terminal', 'calendar', 'gift', 'home', 'plane', 'book', 'coffee', 'phone', 'card'];
export const UI_ICONS = ['over', 'list', 'review', 'sub', 'plus', 'sun', 'moon', 'chev', 'x', 'check', 'trash', 'edit', 'cash', 'card', 'down', 'up', 'usd', 'info', 'warn', 'out', 'logout', 'globe', 'sparkle', 'sliders', 'store', 'merge', 'pipette'];

export const icon = (name, cls = '') => ico(name, cls);
export const tagIcon = () => ico('tag');
export const inheritedIcon = () => ico('inherit');

const SVG = 'http://www.w3.org/2000/svg';
const ELEMENTS = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse']);
const ATTRS = new Set(['d', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'rx', 'ry', 'points']);
const FILLS = new Set(['none', 'currentColor']); // the only fill values allowed

function fill(svg, nodes) {
  for (const [tag, attrs] of nodes) {
    if (!ELEMENTS.has(tag)) continue;
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (ATTRS.has(k) || (k === 'fill' && FILLS.has(v))) el.setAttribute(k, String(v));
    svg.append(el);
  }
}

// Unknown, invalid or failed-to-load icon key stays the tag icon.
export function categoryIcon(key) {
  if (CATEGORY_ICONS.includes(key) || UI_ICONS.includes(key)) return ico(key);
  const name = libName(key), svg = ico('tag');
  if (!name) return svg;
  loadLibrary().then(lib => {
    if (!Object.hasOwn(lib, name)) return;
    svg.replaceChildren(); fill(svg, lib[name].n);
  }).catch(() => {});
  return svg;
}

// Tiny DOM builder. Data goes in as text nodes or `text`, never as markup.
const SVG = 'http://www.w3.org/2000/svg';

// h('button', { class: 'btn', type: 'button', on: { click: fn } }, 'label', childNode)
export function h(tag, props = {}, ...k) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k === 'class' ? 'class' : k, v === true ? '' : v);
  }
  el.append(...kids(...k));
  return el;
}

// Children without null, undefined or false (native append/replaceChildren would print them as text).
export const kids = (...k) => k.flat().filter(x => x != null && x !== false);

// Icon from the sprite in index.html (symbol id "i-<name>").
export function ico(name, cls = '') {
  const svg = document.createElementNS(SVG, 'svg'), use = document.createElementNS(SVG, 'use');
  svg.setAttribute('class', `i ${cls}`.trim()); svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `#i-${name}`); svg.append(use);
  return svg;
}
export function logo(cls = '') {
  const svg = document.createElementNS(SVG, 'svg'), use = document.createElementNS(SVG, 'use');
  svg.setAttribute('class', `logo ${cls}`.trim()); svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', '#logo'); svg.append(use);
  return svg;
}

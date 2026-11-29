// Pure colour helpers for the custom-colour warnings (no DOM). Surfaces and presets mirror web/tokens.css.
const LIGHT = '#FFFFFF', DARK = '#152A25'; // --color-surface, light and dark
export const PRESETS = { // --pal-1..10, [light, dark]
  light: ['#6250d6', '#2f7d1f', '#0b7fa0', '#d4457f', '#a87200', '#a43fb5', '#c9302c', '#0f8a5f', '#d9531f', '#2a78d6'],
  dark: ['#9085e9', '#0ca30c', '#1c9bbd', '#d55181', '#c98500', '#b565c4', '#e66767', '#199e70', '#d95926', '#3987e5'],
};
const MIN_CONTRAST = 3, MIN_DISTANCE = 40; // design 052: the palette's 3:1 bar; RGB distance 0..441

export const isHex = s => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const lum = hex => {
  const [r, g, b] = rgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const distance = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

// Codes for a valid hex: 'pale' (hard to see on light), 'dark' (hard to see on dark), 'close' (near a used colour).
// usedHexes should include preset colours of existing items (see PRESETS). Returns { codes, closeTo }.
export function warnings(hex, usedHexes = []) {
  const codes = [];
  if (!isHex(hex)) return { codes, closeTo: null };
  if (contrast(hex, LIGHT) < MIN_CONTRAST) codes.push('pale');
  if (contrast(hex, DARK) < MIN_CONTRAST) codes.push('dark');
  const closeTo = usedHexes.filter(isHex).find(u => distance(hex, u) < MIN_DISTANCE) ?? null;
  if (closeTo) codes.push('close');
  return { codes, closeTo };
}

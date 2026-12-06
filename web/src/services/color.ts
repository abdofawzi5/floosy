// Pure colour helpers for the custom-colour warnings. Surfaces and presets mirror web/tokens.css.
const LIGHT = '#FFFFFF';
const DARK = '#152A25'; // --color-surface, light and dark
export const PRESETS = {
  light: ['#6250d6', '#2f7d1f', '#0b7fa0', '#d4457f', '#a87200', '#a43fb5', '#c9302c', '#0f8a5f', '#d9531f', '#2a78d6'],
  dark: ['#9085e9', '#0ca30c', '#1c9bbd', '#d55181', '#c98500', '#b565c4', '#e66767', '#199e70', '#d95926', '#3987e5'],
} as const;
const MIN_CONTRAST = 3;
const MIN_DISTANCE = 40; // RGB distance 0..441

export const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
/** Hex for a hex or a `var(--pal-N)` token (preset of `mode`); null for anything else. Used only to pick readable text. */
export const hexOf = (c: string, mode: 'light' | 'dark' = 'light'): string | null => {
  if (isHex(c)) return c;
  const n = /^var\(--pal-(\d+)\)$/.exec(c)?.[1];
  return (n && PRESETS[mode][Number(n) - 1]) || null;
};
/** True when the colour keeps 3:1 contrast on the surface of `mode`, so it may colour an icon. */
export const isLegibleOnSurface = (c: string, mode: 'light' | 'dark'): boolean => {
  const hex = hexOf(c, mode);
  return hex !== null && contrast(hex, mode === 'light' ? LIGHT : DARK) >= MIN_CONTRAST;
};
const rgb = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string): number => {
  const hi = Math.max(lum(a), lum(b));
  const lo = Math.min(lum(a), lum(b));
  return (hi + 0.05) / (lo + 0.05);
};
const distance = (a: string, b: string): number => {
  const rb = rgb(b);
  return Math.hypot(...rgb(a).map((v, i) => v - (rb[i] ?? 0)));
};

export type ColorWarning = 'pale' | 'dark' | 'close';

/** 'pale' (hard to see on light), 'dark' (hard to see on dark), 'close' (near a used colour). */
export function warnings(hex: string, usedHexes: string[] = []): { codes: ColorWarning[]; closeTo: string | null } {
  const codes: ColorWarning[] = [];
  if (!isHex(hex)) return { codes, closeTo: null };
  if (contrast(hex, LIGHT) < MIN_CONTRAST) codes.push('pale');
  if (contrast(hex, DARK) < MIN_CONTRAST) codes.push('dark');
  const closeTo = usedHexes.filter(isHex).find((u) => distance(hex, u) < MIN_DISTANCE) ?? null;
  if (closeTo) codes.push('close');
  return { codes, closeTo };
}

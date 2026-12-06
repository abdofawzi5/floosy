import { contrast, hexOf, isHex } from './color';

// Pure helpers for the Avatar: which logos may be shown and the fallback letter.
const LOGO_OK = /^data:image\/(png|x-icon|gif|jpeg|webp);base64,/;

/** Link logo first, then merchant logo; only raster data: URIs pass. */
export function usableLogos(linkLogo?: string | null, merchantLogo?: string | null): string[] {
  return [linkLogo, merchantLogo].filter((x): x is string => typeof x === 'string' && LOGO_OK.test(x));
}

export const firstLetter = (name: string): string => ([...name.trim()][0] ?? '?').toUpperCase();

/** Text colour for a hex or `var(--pal-N)` fill, resolved against the preset of the active theme mode. */
export const textOnFill = (fill: string, mode: 'light' | 'dark'): 'white' | 'black' => textOn(hexOf(fill, mode) ?? '');

/** Text colour with the better contrast on a hex background; non-hex falls back to white. */
export const textOn = (bg: string): 'white' | 'black' =>
  !isHex(bg) || contrast(bg, '#ffffff') >= contrast(bg, '#000000') ? 'white' : 'black';

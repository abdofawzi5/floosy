// Pure rules for ColorField: which other items share or nearly share a colour, and the warnings for a custom hex.
import { isHex, PRESETS, warnings, type ColorWarning } from './color';

export type OtherColor = { name: string; color: number | null; hex: string | null };
export const DEFAULT_HEX = '#3A7BD5';

/** Names of other items using the same preset (items with a custom hex do not count). */
export const samePreset = (preset: number, others: readonly OtherColor[]): string[] =>
  others.filter((o) => !isHex(o.hex) && o.color === preset).map((o) => o.name);

/** Warning codes for hex, with the names of other items whose colour is close (preset: either theme). */
export function hexWarnings(hex: string, others: readonly OtherColor[]): { codes: ColorWarning[]; close: string[] } {
  const own = warnings(hex).codes.filter((c) => c !== 'close');
  const close = others
    .filter((o) => {
      const used: string[] = isHex(o.hex) ? [o.hex] : [PRESETS.light, PRESETS.dark].flatMap((p) => (o.color === null ? [] : p[o.color] ?? []));
      return warnings(hex, used).codes.includes('close');
    })
    .map((o) => o.name);
  return { codes: close.length ? [...own, 'close'] : own, close };
}

// Pure chart number helpers. The DOM parts (svg, fit) belong to the chart components.
export const H = 220;
export const ML = 46;
export const MR = 22;

export const f1 = (v: number): string => v.toFixed(1);
export const tick = (v: number): string =>
  v >= 10000 ? `${v / 1000}K` : v.toLocaleString('en-US', { maximumFractionDigits: 2 });

export type Scale = { max: number; step: number };

/** Gridline values 0..max and the left/right x of the lines (labels sit on the inline-start side). */
export function gridLines(sc: Scale, w: number, rtl: boolean): { values: number[]; L: number; R: number } {
  const values: number[] = [];
  for (let v = 0; v <= sc.max + 1e-9; v += sc.step) values.push(v);
  return { values, L: rtl ? MR : ML, R: rtl ? w - ML : w - MR };
}

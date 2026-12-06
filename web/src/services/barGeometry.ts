// Pure bar-chart layout: no DOM. Time runs inline-start to inline-end, so x mirrors in RTL.
import { H, ML, MR, f1 } from './chartScale';

export interface BarLayout {
  mt: number;
  mb: number;
  slot: number;
  bw: number;
  /** Show every n-th tick label so labels never overlap. */
  every: number;
  x: (i: number) => number;
  y: (v: number, max: number) => number;
}

export function barLayout(n: number, w: number, rtl: boolean, hasSub: boolean): BarLayout {
  const mt = 14, mb = hasSub ? 40 : 28, ph = H - mt - mb, slot = (w - ML - MR) / n;
  const pos = (i: number) => ML + slot * (i + 0.5);
  return {
    mt, mb, slot,
    bw: Math.min(24, slot * 0.7),
    every: Math.max(1, Math.ceil(46 / slot)),
    x: (i) => (rtl ? w - pos(i) : pos(i)),
    y: (v, max) => mt + ph * (1 - v / max),
  };
}

/** Bar with rounded top corners; `cx` centre, `base` and `top` are y values. */
export function barPath(cx: number, bw: number, base: number, top: number): string {
  const x0 = cx - bw / 2, r = Math.min(4, bw / 2, base - top), b = f1(base);
  return `M${f1(x0)},${b}V${f1(top + r)}Q${f1(x0)},${f1(top)} ${f1(x0 + r)},${f1(top)}H${f1(x0 + bw - r)}Q${f1(x0 + bw)},${f1(top)} ${f1(x0 + bw)},${f1(top + r)}V${b}Z`;
}

/** Bar index under a pointer x (px from the plot's inline-start edge in screen space), clamped. */
export function indexAt(px: number, w: number, n: number, rtl: boolean): number {
  const slot = (w - ML - MR) / n, from = rtl ? w - px : px;
  return Math.max(0, Math.min(n - 1, Math.floor((from - ML) / slot)));
}

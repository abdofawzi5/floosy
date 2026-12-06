import { Ltr } from './Ltr';
import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { barLayout, barPath, indexAt } from '../services/barGeometry';
import { H, ML, f1, gridLines, tick } from '../services/chartScale';
import { niceMax } from '../services/chartTrendCalc';

export interface BarPoint {
  key: string;
  value: number;
  /** Readout text, e.g. "May 2026". */
  label: string;
  /** X-axis label. */
  tick: string;
  tickSub?: string;
}

export interface BarChartProps {
  points: readonly BarPoint[];
  /** Value to money text; the readout isolates it (LTR). */
  format: (value: number) => string;
  /** Text summary of the whole chart for screen readers. */
  ariaLabel: string;
  /** Hint shown until a bar is selected. */
  help: string;
}

const MIN_WIDTH = 120;
const MUTED = 'var(--color-text-muted)';

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.floor(el.clientWidth)));
    ro.observe(el);
    setW(Math.floor(el.clientWidth));
    return () => ro.disconnect();
  }, []);
  return { ref, w };
}

/** SVG bar chart on a zero baseline. Values <= 0 draw no bar. Arrow keys / Home / End / hover pick a bar. */
export function BarChart({ points, format, ariaLabel, help }: BarChartProps) {
  const rtl = useTheme().direction === 'rtl';
  const readoutId = useId();
  const { ref, w } = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const n = points.length;
  const sc = niceMax(points.map((p) => p.value));
  const hasSub = points.some((p) => p.tickSub);
  const geo = barLayout(n, w, rtl, hasSub);
  const grid = gridLines(sc, w, rtl);
  const pick = (i: number) => setSel(Math.max(0, Math.min(n - 1, i)));
  const picked = sel === null ? undefined : points[sel];

  const onKey = (ev: KeyboardEvent) => {
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[ev.key];
    if (step === undefined && ev.key !== 'Home' && ev.key !== 'End') return;
    ev.preventDefault();
    pick(ev.key === 'Home' ? 0 : ev.key === 'End' ? n - 1 : (sel ?? 0) + (step ?? 0));
  };
  const onMove = (ev: PointerEvent<HTMLDivElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    setSel(indexAt(ev.clientX - r.left, w, n, rtl));
  };

  return (
    <div>
      <div
        ref={ref}
        tabIndex={0}
        role="img"
        aria-label={ariaLabel}
        aria-describedby={readoutId}
        onFocus={() => setSel((s) => s ?? 0)}
        onKeyDown={onKey}
        onPointerMove={onMove}
        className="w-full rounded"
        style={{ minHeight: H }}
      >
        {w >= MIN_WIDTH && (
          <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} aria-hidden="true" focusable="false">
            {grid.values.map((v) => {
              const y = geo.y(v, sc.max);
              return (
                <g key={v}>
                  <line x1={grid.L} x2={grid.R} y1={f1(y)} y2={f1(y)} stroke={v === 0 ? 'var(--color-border-strong)' : 'var(--color-border)'} />
                  <text x={rtl ? w - ML + 8 : ML - 8} y={f1(y + 4)} textAnchor={rtl ? 'start' : 'end'} fill={MUTED} fontSize={12} style={{ direction: 'ltr' }}>{tick(v)}</text>
                </g>
              );
            })}
            {points.map((p, i) => (
              <g key={p.key}>
                {p.value > 0 && (
                  <path d={barPath(geo.x(i), geo.bw, geo.y(0, sc.max), geo.y(p.value, sc.max))} fill="var(--color-primary)" opacity={sel === null || sel === i ? 1 : 0.55} />
                )}
                {i % geo.every === 0 && (
                  <>
                    <text x={f1(geo.x(i))} y={H - geo.mb + 16} textAnchor="middle" fill={MUTED} fontSize={12} style={{ direction: 'ltr' }}>{p.tick}</text>
                    {p.tickSub && <text x={f1(geo.x(i))} y={H - geo.mb + 32} textAnchor="middle" fill={MUTED} fontSize={12} style={{ direction: 'ltr' }}>{p.tickSub}</text>}
                  </>
                )}
              </g>
            ))}
          </svg>
        )}
      </div>
      <Typography id={readoutId} variant="body2" color="text.secondary" aria-live="polite" sx={{ mt: 1 }}>
        {picked ? <>{picked.label} · <Ltr>{format(picked.value)}</Ltr></> : help}
      </Typography>
    </div>
  );
}

import { Ltr } from './Ltr';
import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import Button from '@mui/material/Button';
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
  /** With `onSelect`: false for bars that must not act (zero or future). Default true. */
  selectable?: boolean;
  /** With `onSelect`: full per-bar text for screen readers. */
  ariaLabel?: string;
  /** With `onSelect`: text of the touch "open" button in the readout. */
  actionLabel?: string;
}

export interface BarChartProps {
  points: readonly BarPoint[];
  /** Value to money text; the readout isolates it (LTR). */
  format: (value: number) => string;
  /** Text summary of the whole chart for screen readers. */
  ariaLabel: string;
  /** Hint shown until a bar is selected. */
  help: string;
  /** Makes the chart interactive: called with the bar key on click, Enter or Space. A touch tap only selects and shows the action button. */
  onSelect?: (key: string) => void;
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
export function BarChart({ points, format, ariaLabel, help, onSelect }: BarChartProps) {
  const rtl = useTheme().direction === 'rtl';
  const readoutId = useId();
  const { ref, w } = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const [touch, setTouch] = useState(false);
  const n = points.length;
  const sc = niceMax(points.map((p) => p.value));
  const hasSub = points.some((p) => p.tickSub);
  const geo = barLayout(n, w, rtl, hasSub);
  const grid = gridLines(sc, w, rtl);
  const pick = (i: number) => setSel(Math.max(0, Math.min(n - 1, i)));
  const picked = sel === null ? undefined : points[sel];

  const optionId = (i: number) => `${readoutId}-${i}`;
  const canAct = (i: number | null) => i !== null && !!onSelect && points[i]?.selectable !== false;
  const activate = (i: number | null) => {
    const p = i === null ? undefined : points[i];
    if (p && canAct(i)) onSelect?.(p.key);
  };

  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      if (!onSelect) return;
      ev.preventDefault();
      activate(sel);
      return;
    }
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[ev.key];
    if (step === undefined && ev.key !== 'Home' && ev.key !== 'End') return;
    ev.preventDefault();
    pick(ev.key === 'Home' ? 0 : ev.key === 'End' ? n - 1 : (sel ?? 0) + (step ?? 0));
  };
  const indexOf = (ev: MouseEvent<HTMLDivElement>) =>
    indexAt(ev.clientX - ev.currentTarget.getBoundingClientRect().left, w, n, rtl);
  const onMove = (ev: PointerEvent<HTMLDivElement>) => {
    setTouch(ev.pointerType === 'touch');
    setSel(indexOf(ev));
  };
  const onClick = (ev: MouseEvent<HTMLDivElement>) => {
    const i = indexOf(ev);
    setSel(i);
    if (!touch) activate(i);
  };

  return (
    <div>
      <div
        ref={ref}
        tabIndex={0}
        role={onSelect ? 'listbox' : 'img'}
        aria-label={ariaLabel}
        aria-describedby={readoutId}
        aria-activedescendant={onSelect && sel !== null ? optionId(sel) : undefined}
        onFocus={() => setSel((s) => s ?? 0)}
        onKeyDown={onKey}
        onPointerMove={onMove}
        onPointerDown={onSelect ? (ev) => setTouch(ev.pointerType === 'touch') : undefined}
        onClick={onSelect ? onClick : undefined}
        className="w-full rounded"
        style={{ minHeight: H, cursor: canAct(sel) ? 'pointer' : undefined }}
      >
        {onSelect && points.map((p, i) => (
          <div key={p.key} id={optionId(i)} role="option" aria-selected={sel === i} aria-disabled={p.selectable === false || undefined} aria-label={p.ariaLabel ?? p.label} className="sr-only" />
        ))}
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
        {picked ? (picked.selectable === false && picked.value <= 0 ? picked.label : <>{picked.label} · <Ltr>{format(picked.value)}</Ltr></>) : help}
        {touch && picked?.actionLabel && canAct(sel) && (
          <Button variant="outlined" onClick={() => activate(sel)} sx={{ display: 'flex', mt: 1, minHeight: 44 }}>{picked.actionLabel}</Button>
        )}
      </Typography>
    </div>
  );
}

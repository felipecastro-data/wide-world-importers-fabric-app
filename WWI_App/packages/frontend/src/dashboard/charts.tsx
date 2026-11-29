import { AnimatePresence, motion } from 'framer-motion';
import { useId, useMemo, useState } from 'react';

import type { MonthRow } from './transform';
import { formatCurrencyCompact, formatNumber, formatNumberCompact, formatPercent } from './transform';
import { useWidth } from './use-width';

type Metric = 'revenue' | 'profit' | 'units';

/** Catmull-Rom spline through points, emitted as cubic Béziers (smooth, passes every point). */
function smoothPath(points: readonly [number, number][]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M${points[0]![0]},${points[0]![1]}`;
  let d = `M${points[0]![0]},${points[0]![1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export function TrendChart({ months, metric }: { months: readonly MonthRow[]; metric: Metric }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const gid = useId();
  const height = 280;
  const pad = { top: 24, right: 16, bottom: 32, left: 56 };
  const w = Math.max(width, 320);
  const innerW = w - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const series = metric === 'units' ? [{ key: 'units' as const, color: 'var(--color-chart-3)' }]
    : metric === 'profit' ? [{ key: 'profit' as const, color: 'var(--color-chart-2)' }]
    : [
        { key: 'revenue' as const, color: 'var(--color-chart-1)' },
        { key: 'profit' as const, color: 'var(--color-chart-2)' },
      ];
  const fmt = metric === 'units' ? formatNumberCompact : formatCurrencyCompact;
  const max = Math.max(1, ...months.flatMap((m) => series.map((s) => m[s.key]))) * 1.1;
  const x = (i: number) => pad.left + (months.length <= 1 ? innerW / 2 : (i / (months.length - 1)) * innerW);
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);

  const paths = useMemo(
    () =>
      series.map((s) => {
        const pts = months.map((m, i) => [x(i), y(m[s.key])] as [number, number]);
        const line = smoothPath(pts);
        const area = pts.length ? `${line} L${x(months.length - 1)},${pad.top + innerH} L${x(0)},${pad.top + innerH} Z` : '';
        return { ...s, line, area };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [months, metric, w]
  );

  const step = months.length > 1 ? innerW / (months.length - 1) : innerW;
  const h = hover !== null ? months[hover] : undefined;

  return (
    <div ref={ref} className="relative w-full">
      <svg
        width={w}
        height={height}
        role="img"
        aria-label={`Monthly ${metric} trend`}
        onMouseLeave={() => setHover(null)}
        className="block max-w-full overflow-visible"
      >
        <defs>
          {paths.map((p) => (
            <linearGradient key={p.key} id={`${gid}-${p.key}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={p.color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={p.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={w - pad.right} y1={y(t)} y2={y(t)} stroke="var(--color-border)" strokeDasharray="3 5" />
            <text x={pad.left - 10} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--color-muted-foreground)">
              {fmt(t)}
            </text>
          </g>
        ))}
        {months.map((m, i) => (
          <text key={m.key} x={x(i)} y={height - 8} textAnchor="middle" fontSize={11} fill="var(--color-muted-foreground)">
            {m.label}
          </text>
        ))}
        {paths.map((p, i) => (
          <g key={`${p.key}-${metric}-${w}`}>
            <motion.path
              d={p.area}
              fill={`url(#${gid}-${p.key})`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.5 + i * 0.15 }}
            />
            <motion.path
              d={p.line}
              fill="none"
              stroke={p.color}
              strokeWidth={3}
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.4, delay: i * 0.15, ease: [0.65, 0, 0.35, 1] }}
            />
          </g>
        ))}
        {h && hover !== null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} stroke="var(--color-muted-foreground)" strokeOpacity={0.4} />
            {paths.map((p) => (
              <circle key={p.key} cx={x(hover)} cy={y(h[p.key])} r={5} fill="var(--color-popover)" stroke={p.color} strokeWidth={3} />
            ))}
          </g>
        )}
        {months.map((m, i) => (
          <rect
            key={m.key}
            x={x(i) - step / 2}
            y={pad.top}
            width={step}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
      </svg>
      <AnimatePresence>
        {h && hover !== null && (
          <motion.div
            key="tip"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute top-0 rounded-2xl border border-border bg-popover px-300 py-200 text-200 leading-200 text-popover-foreground shadow-lg"
            style={{ left: Math.min(Math.max(x(hover) - 80, 0), w - 170), width: 160 }}
          >
            <p className="font-semibold">{h.label} {h.key.slice(0, 4)}</p>
            <p>Revenue <b className="tabular-nums">{formatCurrencyCompact(h.revenue)}</b></p>
            <p>Profit <b className="tabular-nums">{formatCurrencyCompact(h.profit)}</b></p>
            <p>Orders <b className="tabular-nums">{formatNumber(h.orders)}</b></p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Semicircle gauge for a 0..1 ratio. */
export function Gauge({ ratio, label }: { ratio: number; label: string }) {
  const gid = useId();
  const r = 80;
  const c = Math.PI * r;
  const clamped = Math.max(0, Math.min(1, ratio));
  return (
    <div className="relative mx-auto w-full max-w-[240px]">
      <svg viewBox="0 0 200 116" role="img" aria-label={`${label}: ${formatPercent(ratio)}`} className="w-full">
        <defs>
          <linearGradient id={gid} x1="0" x2="1">
            <stop offset="0%" stopColor="var(--color-chart-1)" />
            <stop offset="100%" stopColor="var(--color-chart-2)" />
          </linearGradient>
        </defs>
        <path d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke="var(--color-muted)" strokeWidth={16} strokeLinecap="round" />
        <motion.path
          d="M20,100 A80,80 0 0 1 180,100"
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={16}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - clamped) }}
          transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <p className="font-numeric text-hero-800 leading-hero-800 font-semibold tabular-nums">{formatPercent(ratio)}</p>
        <p className="text-200 leading-200 text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

const DONUT_COLORS = ['var(--color-chart-1)', 'var(--color-chart-2)', 'var(--color-chart-3)', 'var(--color-chart-4)', 'var(--color-chart-5)'];

export function Donut({ slices }: { slices: readonly { label: string; value: number }[] }) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const r = 60;
  const c = 2 * Math.PI * r;
  const offsets = slices.map((_, i) => slices.slice(0, i).reduce((sum, x) => sum + (x.value / total) * c, 0));
  return (
    <div className="flex flex-wrap items-center gap-600">
      <svg viewBox="0 0 160 160" className="w-[150px] shrink-0 -rotate-90" role="img" aria-label="Revenue share by segment">
        <circle cx={80} cy={80} r={r} fill="none" stroke="var(--color-muted)" strokeWidth={22} />
        {slices.map((s, i) => {
          const len = (s.value / total) * c;
          return (
            <motion.circle
              key={s.label}
              cx={80}
              cy={80}
              r={r}
              fill="none"
              stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
              strokeWidth={22}
              strokeDasharray={`${Math.max(len - 3, 0)} ${c}`}
              initial={{ strokeDashoffset: 0, opacity: 0 }}
              animate={{ strokeDashoffset: -offsets[i]!, opacity: 1 }}
              transition={{ duration: 1, delay: 0.2 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
            />
          );
        })}
      </svg>
      <ul className="flex min-w-0 flex-1 flex-col gap-200">
        {slices.map((s, i) => (
          <li key={s.label} className="flex items-center gap-200 text-300 leading-300">
            <span className="size-[10px] shrink-0 rounded-full" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
            <span className="min-w-0 flex-1 truncate">{s.label}</span>
            <span className="font-semibold tabular-nums">{formatPercent(s.value / total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tiny inline trend line for KPI tiles. */
export function Sparkline({ values, color }: { values: readonly number[]; color: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 28 - ((v - min) / span) * 24] as [number, number]);
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-[32px] w-full" aria-hidden>
      <motion.path
        d={smoothPath(pts)}
        fill="none"
        stroke={color}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.4, ease: 'easeInOut', delay: 0.4 }}
      />
    </svg>
  );
}

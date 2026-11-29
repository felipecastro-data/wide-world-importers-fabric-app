import { motion } from 'framer-motion';
import { useState } from 'react';

import type { StateRow } from './transform';
import { formatCurrencyCompact, formatNumber, formatPercent, margin } from './transform';

// Tile-grid map of the US: one equal-size tile per state, laid out by rough geography.
// [abbreviation, column, row]
const TILES: Record<string, [string, number, number]> = {
  Alaska: ['AK', 0, 0], Maine: ['ME', 11, 0],
  Vermont: ['VT', 10, 1], 'New Hampshire': ['NH', 11, 1],
  Washington: ['WA', 1, 2], Idaho: ['ID', 2, 2], Montana: ['MT', 3, 2], 'North Dakota': ['ND', 4, 2],
  Minnesota: ['MN', 5, 2], Illinois: ['IL', 6, 2], Wisconsin: ['WI', 7, 2], Michigan: ['MI', 8, 2],
  'New York': ['NY', 9, 2], 'Rhode Island': ['RI', 10, 2], Massachusetts: ['MA', 11, 2],
  Oregon: ['OR', 1, 3], Nevada: ['NV', 2, 3], Wyoming: ['WY', 3, 3], 'South Dakota': ['SD', 4, 3],
  Iowa: ['IA', 5, 3], Indiana: ['IN', 6, 3], Ohio: ['OH', 7, 3], Pennsylvania: ['PA', 8, 3],
  'New Jersey': ['NJ', 9, 3], Connecticut: ['CT', 10, 3],
  California: ['CA', 1, 4], Utah: ['UT', 2, 4], Colorado: ['CO', 3, 4], Nebraska: ['NE', 4, 4],
  Missouri: ['MO', 5, 4], Kentucky: ['KY', 6, 4], 'West Virginia': ['WV', 7, 4], Virginia: ['VA', 8, 4],
  Maryland: ['MD', 9, 4], Delaware: ['DE', 10, 4],
  Arizona: ['AZ', 2, 5], 'New Mexico': ['NM', 3, 5], Kansas: ['KS', 4, 5], Arkansas: ['AR', 5, 5],
  Tennessee: ['TN', 6, 5], 'North Carolina': ['NC', 7, 5], 'South Carolina': ['SC', 8, 5],
  'District of Columbia': ['DC', 9, 5],
  Oklahoma: ['OK', 4, 6], Louisiana: ['LA', 5, 6], Mississippi: ['MS', 6, 6], Alabama: ['AL', 7, 6],
  Georgia: ['GA', 8, 6],
  Hawaii: ['HI', 0, 7], Texas: ['TX', 4, 7], Florida: ['FL', 9, 7],
};

function tileFor(name: string) {
  // WWI labels territories like "Puerto Rico (US Territory)"; strip the suffix before lookup.
  return TILES[name] ?? TILES[name.replace(/\s*\(.*\)\s*$/, '')];
}

export function StateMap({ states }: { states: readonly StateRow[] }) {
  const [active, setActive] = useState<StateRow | null>(null);
  const max = Math.max(1, ...states.map((s) => s.revenue));
  const mapped = states.filter((s) => tileFor(s.stateProvince));
  const unmapped = states.filter((s) => !tileFor(s.stateProvince));
  const shown = active ?? states[0] ?? null;
  const size = 44;
  const gap = 6;

  return (
    <div className="flex flex-col gap-400 lg:flex-row lg:items-center">
      <div className="min-w-0 flex-1 overflow-x-auto">
        <svg
          viewBox={`0 0 ${12 * (size + gap)} ${8 * (size + gap)}`}
          className="w-full min-w-[420px]"
          role="img"
          aria-label="Revenue by state"
          onMouseLeave={() => setActive(null)}
        >
          {mapped.map((s, i) => {
            const [abbr, col, row] = tileFor(s.stateProvince)!;
            const intensity = Math.sqrt(s.revenue / max);
            const isActive = shown?.stateProvince === s.stateProvince;
            return (
              <motion.g
                key={s.stateProvince}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 + i * 0.012, type: 'spring', stiffness: 260, damping: 20 }}
                style={{ transformOrigin: `${col * (size + gap) + size / 2}px ${row * (size + gap) + size / 2}px` }}
                onMouseEnter={() => setActive(s)}
                onFocus={() => setActive(s)}
                tabIndex={0}
                role="button"
                aria-label={`${s.stateProvince}: ${formatCurrencyCompact(s.revenue)} revenue`}
                className="cursor-pointer outline-none"
              >
                <rect
                  x={col * (size + gap)}
                  y={row * (size + gap)}
                  width={size}
                  height={size}
                  rx={12}
                  fill={`color-mix(in oklab, var(--color-chart-1) ${Math.round(18 + intensity * 82)}%, var(--color-muted))`}
                  stroke={isActive ? 'var(--color-foreground)' : 'transparent'}
                  strokeWidth={2}
                />
                <text
                  x={col * (size + gap) + size / 2}
                  y={row * (size + gap) + size / 2}
                  dy="0.35em"
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  fill={intensity > 0.55 ? 'white' : 'var(--color-foreground)'}
                  pointerEvents="none"
                >
                  {abbr}
                </text>
              </motion.g>
            );
          })}
        </svg>
        {unmapped.length > 0 && (
          <p className="mt-200 text-200 leading-200 text-muted-foreground">
            Also: {unmapped.map((s) => `${s.stateProvince} (${formatCurrencyCompact(s.revenue)})`).join(', ')}
          </p>
        )}
      </div>
      {shown && (
        <motion.div
          key={shown.stateProvince}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          className="rounded-3xl bg-secondary p-500 lg:w-[220px]"
        >
          <p className="text-200 leading-200 font-semibold uppercase tracking-widest text-muted-foreground">
            {shown.salesTerritory}
          </p>
          <p className="font-heading text-500 leading-500 font-semibold">{shown.stateProvince}</p>
          <dl className="mt-300 grid grid-cols-2 gap-300 text-200 leading-200">
            <div>
              <dt className="text-muted-foreground">Revenue</dt>
              <dd className="font-numeric text-400 leading-400 font-semibold tabular-nums">{formatCurrencyCompact(shown.revenue)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Margin</dt>
              <dd className="font-numeric text-400 leading-400 font-semibold tabular-nums">{formatPercent(margin(shown.revenue, shown.profit))}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Units</dt>
              <dd className="font-numeric text-400 leading-400 font-semibold tabular-nums">{formatNumber(shown.units)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Customers</dt>
              <dd className="font-numeric text-400 leading-400 font-semibold tabular-nums">{formatNumber(shown.customers)}</dd>
            </div>
          </dl>
        </motion.div>
      )}
    </div>
  );
}

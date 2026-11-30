import { motion } from 'framer-motion';
import {
  BadgeDollarSign,
  Boxes,
  Database,
  Moon,
  Package,
  RefreshCw,
  ShoppingCart,
  Snowflake,
  Sun,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { useTheme } from '@/hooks/theme.context';
import { cn } from '@/lib/utils';

import { ChatPanel } from './ChatPanel';
import { Donut, Gauge, Sparkline, TrendChart } from './charts';
import { useDashboard, type DashboardData } from './data';
import { rise, stagger } from './motion';
import { Bar, Card, CountUp, Empty, Segmented, Skeleton } from './primitives';
import { StateMap } from './StateMap';
import {
  byTerritory,
  formatCurrency,
  formatCurrencyCompact,
  formatDay,
  formatNumber,
  formatNumberCompact,
  formatPercent,
  initials,
  margin,
  toMonthly,
} from './transform';

export function Dashboard() {
  const { state, reload } = useDashboard();

  return (
    <div className="ocean-backdrop relative min-h-full overflow-x-clip font-base text-foreground">
      <div aria-hidden className="orb left-[-120px] top-[30%] size-[360px] bg-chart-1" />
      <div aria-hidden className="orb right-[-140px] top-[60%] size-[420px] bg-chart-2 [animation-delay:-8s]" />

      <div className="relative mx-auto flex max-w-[1440px] flex-col gap-600 px-400 py-600 md:px-800 md:py-800">
        <Header data={state.status === 'ready' ? state.data : null} onReload={reload} loading={state.status === 'loading'} />

        {state.status === 'error' && (
          <div role="alert" className="glass rounded-4xl p-600">
            <p className="font-heading text-500 leading-500 font-semibold">The warehouse data could not be loaded</p>
            <p className="mt-200 text-300 leading-300 text-muted-foreground">{state.message}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-400 inline-flex items-center gap-200 rounded-full bg-primary px-500 py-200 text-300 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <RefreshCw className="icon-size-200" aria-hidden /> Try again
            </button>
          </div>
        )}

        {state.status === 'loading' && <LoadingGrid />}
        {state.status === 'ready' && <Body data={state.data} />}

        <footer className="pb-400 text-center text-200 leading-200 text-muted-foreground">
          Fabric App · data from <span className="font-semibold">WWI_Warehouse</span> serving tables (<code>app.*</code>) ·
          refreshed only on demand by <code>app.usp_refresh_serving_tables</code>
        </footer>
      </div>
      <ChatPanel />
    </div>
  );
}

function Header({ data, onReload, loading }: { data: DashboardData | null; onReload: () => void; loading: boolean }) {
  const { isDark, toggleTheme } = useTheme();
  const k = data?.kpis;
  return (
    <motion.header
      initial={{ y: -12 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-wrap items-end justify-between gap-400"
    >
      <div className="min-w-0">
        <p className="flex items-center gap-200 text-200 leading-200 font-semibold uppercase tracking-widest text-brand-foreground">
          <span className="relative flex size-[8px]">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-positive opacity-60" />
            <span className="relative inline-flex size-[8px] rounded-full bg-positive" />
          </span>
          Wide World Importers
        </p>
        <h1 className="font-heading text-hero-800 leading-hero-800 font-bold tracking-tight md:text-hero-900 md:leading-hero-900">
          Sales Command Center
        </h1>
        <p className="mt-100 text-300 leading-300 text-muted-foreground">
          {k
            ? `${formatNumber(k.saleLines)} sale lines · ${formatDay(k.firstSaleDate)} – ${formatDay(k.lastSaleDate)}`
            : 'Loading 50M+ sale lines from the Fabric warehouse…'}
        </p>
      </div>
      <div className="flex items-center gap-200">
        {k && (
          <span className="glass hidden items-center gap-200 rounded-full px-400 py-200 text-200 leading-200 text-muted-foreground sm:inline-flex">
            <Database className="icon-size-200 text-brand-foreground" aria-hidden />
            Snapshot {k.refreshedAt.slice(0, 16).replace('T', ' ')} UTC
          </span>
        )}
        <IconButton label="Reload data" onClick={onReload} disabled={loading}>
          <RefreshCw className={cn('icon-size-300', loading && 'animate-spin')} aria-hidden />
        </IconButton>
        <IconButton label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme}>
          {isDark ? <Sun className="icon-size-300" aria-hidden /> : <Moon className="icon-size-300" aria-hidden />}
        </IconButton>
      </div>
    </motion.header>
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="glass inline-flex size-[44px] items-center justify-center rounded-full text-foreground transition-transform hover:scale-105 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {children}
    </button>
  );
}

function LoadingGrid() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard" className="grid grid-cols-1 gap-600 md:grid-cols-2 xl:grid-cols-6">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-[150px] xl:col-span-1" />
      ))}
      <Skeleton className="h-[380px] md:col-span-2 xl:col-span-4" />
      <Skeleton className="h-[380px] md:col-span-2 xl:col-span-2" />
      <Skeleton className="h-[360px] md:col-span-2 xl:col-span-6" />
    </div>
  );
}

function Body({ data }: { data: DashboardData }) {
  const months = useMemo(() => toMonthly(data.daily), [data.daily]);
  const territories = useMemo(() => byTerritory(data.states), [data.states]);
  const [metric, setMetric] = useState<'revenue' | 'profit' | 'units'>('revenue');
  const [segType, setSegType] = useState<'Category' | 'BuyingGroup'>('BuyingGroup');
  const k = data.kpis;

  if (!k) return <Card><Empty>No KPI snapshot yet. Run app.usp_refresh_serving_tables in this workspace’s warehouse.</Empty></Card>;

  const m = margin(k.revenue, k.profit);
  const tiles: { label: string; value: number; format: (n: number) => string; icon: LucideIcon; spark: number[]; color: string; note: string }[] = [
    { label: 'Revenue', value: k.revenue, format: formatCurrencyCompact, icon: BadgeDollarSign, spark: months.map((x) => x.revenue), color: 'var(--color-chart-1)', note: 'excl. tax' },
    { label: 'Profit', value: k.profit, format: formatCurrencyCompact, icon: TrendingUp, spark: months.map((x) => x.profit), color: 'var(--color-chart-2)', note: `${formatPercent(m)} margin` },
    { label: 'Orders', value: k.orders, format: formatNumberCompact, icon: ShoppingCart, spark: months.map((x) => x.orders), color: 'var(--color-chart-3)', note: `${formatCurrencyCompact(k.orders ? k.revenue / k.orders : 0)} avg order` },
    { label: 'Units', value: k.units, format: formatNumberCompact, icon: Package, spark: months.map((x) => x.units), color: 'var(--color-chart-4)', note: `${formatNumber(k.orders ? k.units / k.orders : 0)} per order` },
    { label: 'Customers', value: k.customers, format: formatNumber, icon: Users, spark: [], color: 'var(--color-chart-5)', note: `${formatNumber(k.salespeople)} salespeople` },
    { label: 'Stock items', value: k.stockItems, format: formatNumber, icon: Boxes, spark: [], color: 'var(--color-chart-1)', note: `${formatCurrencyCompact(k.tax)} tax collected` },
  ];

  const segments = data.segments.filter((s) => s.segmentType === segType);
  const topCustomerMax = Math.max(1, ...data.customers.map((c) => c.revenue));
  const topItemMax = Math.max(1, ...data.stockItems.map((i) => i.units));
  const territoryMax = Math.max(1, ...territories.map((t) => t.revenue));
  const peopleMax = Math.max(1, ...data.people.map((p) => p.revenue));

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="grid grid-cols-1 gap-600 md:grid-cols-2 xl:grid-cols-6">
      {tiles.map((t) => (
        <motion.div
          key={t.label}
          variants={rise}
          whileHover={{ y: -4 }}
          className="glass relative flex min-w-0 flex-col gap-200 overflow-hidden rounded-4xl p-500"
        >
          <div className="flex items-center justify-between">
            <p className="text-200 leading-200 font-semibold uppercase tracking-widest text-muted-foreground">{t.label}</p>
            <span className="flex size-[32px] items-center justify-center rounded-full" style={{ background: `color-mix(in oklab, ${t.color} 18%, transparent)`, color: t.color }}>
              <t.icon className="icon-size-200" aria-hidden />
            </span>
          </div>
          <p className="font-numeric text-hero-700 leading-hero-700 font-semibold">
            <CountUp value={t.value} format={t.format} />
          </p>
          <p className="text-200 leading-200 text-muted-foreground">{t.note}</p>
          {t.spark.length > 1 && <Sparkline values={t.spark} color={t.color} />}
        </motion.div>
      ))}

      <Card
        eyebrow="Monthly trend"
        title="Revenue & profit through the year"
        className="md:col-span-2 xl:col-span-4"
        action={
          <Segmented
            label="Trend metric"
            value={metric}
            onChange={setMetric}
            options={[
              { value: 'revenue', label: 'Revenue' },
              { value: 'profit', label: 'Profit' },
              { value: 'units', label: 'Units' },
            ]}
          />
        }
      >
        {months.length ? <TrendChart months={months} metric={metric} /> : <Empty>No daily sales in the snapshot.</Empty>}
      </Card>

      <Card eyebrow="Health" title="Profit margin" className="md:col-span-2 xl:col-span-2">
        <Gauge ratio={m} label="of revenue is profit" />
        <dl className="grid grid-cols-2 gap-300">
          {[
            ['Avg order value', formatCurrency(k.orders ? k.revenue / k.orders : 0)],
            ['Profit / order', formatCurrency(k.orders ? k.profit / k.orders : 0)],
            ['Revenue / customer', formatCurrencyCompact(k.customers ? k.revenue / k.customers : 0)],
            ['Lines / order', formatNumber(k.orders ? k.saleLines / k.orders : 0)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-3xl bg-secondary p-300">
              <dt className="text-200 leading-200 text-muted-foreground">{label}</dt>
              <dd className="font-numeric text-400 leading-400 font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card eyebrow="Geography" title="Where revenue comes from" className="md:col-span-2 xl:col-span-4">
        {data.states.length ? <StateMap states={data.states} /> : <Empty>No state data in the snapshot.</Empty>}
      </Card>

      <Card eyebrow="Sales territories" title="Territory ranking" className="md:col-span-2 xl:col-span-2">
        <ol className="flex flex-col gap-400">
          {territories.map((t, i) => (
            <li key={t.territory} className="flex flex-col gap-100">
              <div className="flex items-baseline justify-between gap-200 text-300 leading-300">
                <span className="truncate font-semibold">{t.territory}</span>
                <span className="font-numeric tabular-nums">{formatCurrencyCompact(t.revenue)}</span>
              </div>
              <Bar ratio={t.revenue / territoryMax} color="linear-gradient(90deg, var(--color-chart-1), var(--color-chart-2))" delay={0.1 * i} />
              <p className="text-200 leading-200 text-muted-foreground">
                {t.states} states · {formatPercent(margin(t.revenue, t.profit))} margin
              </p>
            </li>
          ))}
        </ol>
      </Card>

      <Card
        eyebrow="Customer mix"
        title="Revenue by segment"
        className="md:col-span-2 xl:col-span-2"
        action={
          <Segmented
            label="Segment type"
            value={segType}
            onChange={setSegType}
            options={[
              { value: 'BuyingGroup', label: 'Group' },
              { value: 'Category', label: 'Category' },
            ]}
          />
        }
      >
        {segments.length ? <Donut slices={segments.map((s) => ({ label: s.segment, value: s.revenue }))} /> : <Empty>No segments.</Empty>}
      </Card>

      <Card eyebrow="Top 10" title="Best customers" className="md:col-span-2 xl:col-span-4">
        <ol className="grid grid-cols-1 gap-x-600 gap-y-300 lg:grid-cols-2">
          {data.customers.map((c, i) => (
            <li key={c.id} className="flex items-center gap-300">
              <span className="flex size-[28px] shrink-0 items-center justify-center rounded-full bg-muted text-200 font-semibold tabular-nums">{c.rank}</span>
              <div className="flex min-w-0 flex-1 flex-col gap-100">
                <div className="flex items-baseline justify-between gap-200 text-300 leading-300">
                  <span className="truncate font-semibold" title={c.customer}>{c.customer}</span>
                  <span className="font-numeric tabular-nums">{formatCurrencyCompact(c.revenue)}</span>
                </div>
                <Bar ratio={c.revenue / topCustomerMax} color="var(--color-chart-1)" delay={0.05 * i} />
                <p className="truncate text-200 leading-200 text-muted-foreground">{c.buyingGroup} · {formatNumber(c.orders)} orders</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <Card eyebrow="Top 15 by units" title="Best-selling stock items" className="md:col-span-2 xl:col-span-6">
        <ol className="grid grid-cols-1 gap-x-800 gap-y-300 md:grid-cols-2 xl:grid-cols-3">
          {data.stockItems.map((s, i) => (
            <li key={s.id} className="flex flex-col gap-100">
              <div className="flex items-baseline justify-between gap-200 text-300 leading-300">
                <span className="flex min-w-0 items-center gap-100 truncate font-semibold" title={s.stockItem}>
                  {s.isChillerStock && <Snowflake className="icon-size-200 shrink-0 text-chart-1" aria-label="Chiller stock" />}
                  <span className="truncate">{s.stockItem}</span>
                </span>
                <span className="shrink-0 font-numeric tabular-nums">{formatNumberCompact(s.units)}</span>
              </div>
              <Bar ratio={s.units / topItemMax} color="var(--color-chart-3)" delay={0.03 * i} />
            </li>
          ))}
        </ol>
      </Card>

      <motion.section variants={rise} className="flex flex-col gap-400 md:col-span-2 xl:col-span-6">
        <div>
          <p className="text-200 leading-200 font-semibold uppercase tracking-widest text-muted-foreground">The team</p>
          <h2 className="font-heading text-500 leading-500 font-semibold">Salespeople</h2>
        </div>
        <motion.ul variants={stagger} className="grid grid-cols-1 gap-400 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {data.people.map((p) => (
            <motion.li
              key={p.id}
              variants={rise}
              whileHover={{ y: -6, rotate: -0.4 }}
              className="glass flex flex-col gap-300 rounded-4xl p-500"
            >
              <div className="flex items-center gap-300">
                <span
                  className="flex size-[48px] shrink-0 items-center justify-center rounded-full font-heading text-400 font-semibold text-primary-foreground"
                  style={{ background: `linear-gradient(135deg, var(--color-chart-${(p.rank % 5) + 1}), var(--color-chart-${((p.rank + 1) % 5) + 1}))` }}
                  aria-hidden
                >
                  {initials(p.employee)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{p.employee}</p>
                  <p className="text-200 leading-200 text-muted-foreground">#{p.rank} by revenue</p>
                </div>
              </div>
              <p className="font-numeric text-600 leading-600 font-semibold tabular-nums">{formatCurrencyCompact(p.revenue)}</p>
              <Bar ratio={p.revenue / peopleMax} color="linear-gradient(90deg, var(--color-chart-2), var(--color-chart-1))" />
              <p className="text-200 leading-200 text-muted-foreground">
                {formatPercent(margin(p.revenue, p.profit))} margin · {formatNumberCompact(p.orders)} orders · {formatNumber(p.customers)} customers
              </p>
            </motion.li>
          ))}
        </motion.ul>
      </motion.section>
    </motion.div>
  );
}

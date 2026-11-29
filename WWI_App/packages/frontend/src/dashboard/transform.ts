// Pure helpers: formatting and client-side roll-ups of the app.* serving tables.

export interface DailyRow {
  saleDate: string; // YYYY-MM-DD
  revenue: number;
  profit: number;
  units: number;
  orders: number;
}

export interface MonthRow {
  key: string; // YYYY-MM
  label: string; // Jan
  revenue: number;
  profit: number;
  units: number;
  orders: number;
}

export interface StateRow {
  stateProvince: string;
  country: string;
  salesTerritory: string;
  revenue: number;
  profit: number;
  units: number;
  customers: number;
}

export interface TerritoryRow {
  territory: string;
  revenue: number;
  profit: number;
  states: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Normalises a GraphQL date (Date object or ISO string) to YYYY-MM-DD, in UTC. */
export function toIsoDate(value: Date | string): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

/** GraphQL decimals/longs may arrive as strings; coerce, treating junk as 0. */
export function num(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function toMonthly(daily: readonly DailyRow[]): MonthRow[] {
  const byMonth = new Map<string, MonthRow>();
  for (const d of daily) {
    const key = d.saleDate.slice(0, 7);
    const row =
      byMonth.get(key) ??
      { key, label: MONTHS[Number(key.slice(5, 7)) - 1] ?? key, revenue: 0, profit: 0, units: 0, orders: 0 };
    row.revenue += d.revenue;
    row.profit += d.profit;
    row.units += d.units;
    row.orders += d.orders;
    byMonth.set(key, row);
  }
  return [...byMonth.values()].sort((a, b) => a.key.localeCompare(b.key));
}

export function byTerritory(states: readonly StateRow[]): TerritoryRow[] {
  const map = new Map<string, TerritoryRow>();
  for (const s of states) {
    const row = map.get(s.salesTerritory) ?? { territory: s.salesTerritory, revenue: 0, profit: 0, states: 0 };
    row.revenue += s.revenue;
    row.profit += s.profit;
    row.states += 1;
    map.set(s.salesTerritory, row);
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue);
}

/** Profit / revenue as a 0..1 ratio; 0 when there is no revenue. */
export function margin(revenue: number, profit: number): number {
  return revenue > 0 ? profit / revenue : 0;
}

export function formatCurrencyCompact(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: Math.abs(value) >= 1000 ? 1 : 0,
  }).format(value);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}

export function formatNumberCompact(value: number): string {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value);
}

export function formatPercent(ratio: number, digits = 1): string {
  return `${(ratio * 100).toFixed(digits)}%`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]![0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]![0] ?? '') : '';
  return (first + last).toUpperCase();
}

/** Formats YYYY-MM-DD as "Jan 1, 2000" without timezone drift. */
export function formatDay(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

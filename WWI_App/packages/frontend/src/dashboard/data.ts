// Loads every dashboard dataset from the read-only `wwiwarehouse` connector
// (app.* serving tables) in parallel, then normalises GraphQL scalars.
import { useCallback, useEffect, useState } from 'react';

import { getRayfinClient } from '@/lib/rayfin-client';

import { num, toIsoDate, type DailyRow, type StateRow } from './transform';

export interface Kpis {
  revenue: number;
  profit: number;
  tax: number;
  units: number;
  orders: number;
  customers: number;
  stockItems: number;
  salespeople: number;
  saleLines: number;
  firstSaleDate: string;
  lastSaleDate: string;
  refreshedAt: string;
}

export interface SegmentRow {
  segmentType: string;
  segment: string;
  revenue: number;
  profit: number;
  customers: number;
}

export interface CustomerRow {
  id: number;
  customer: string;
  category: string;
  buyingGroup: string;
  revenue: number;
  profit: number;
  orders: number;
  rank: number;
}

export interface StockItemRow {
  id: number;
  stockItem: string;
  brand: string;
  color: string;
  isChillerStock: boolean;
  units: number;
  revenue: number;
  profit: number;
  rank: number;
}

export interface PersonRow {
  id: number;
  employee: string;
  preferredName: string;
  revenue: number;
  profit: number;
  orders: number;
  customers: number;
  rank: number;
}

export interface DashboardData {
  kpis: Kpis | null;
  daily: DailyRow[];
  states: StateRow[];
  segments: SegmentRow[];
  customers: CustomerRow[];
  stockItems: StockItemRow[];
  people: PersonRow[];
}

export async function loadDashboard(): Promise<DashboardData> {
  const client = await getRayfinClient();
  const w = client.connectors.wwiwarehouse;

  const [kpi, daily, states, segments, customers, items, people] = await Promise.all([
    w.KpiSummary.select([
      'kpiId', 'revenue', 'profit', 'tax', 'units', 'orders', 'customers',
      'stockItems', 'salespeople', 'saleLines', 'firstSaleDate', 'lastSaleDate', 'refreshedAt',
    ]).first(1).execute(),
    w.SalesDaily.select(['saleDate', 'revenue', 'profit', 'units', 'orders'])
      .orderBy({ saleDate: 'asc' }).first(1000).execute(),
    w.SalesByState.select(['stateProvince', 'country', 'salesTerritory', 'revenue', 'profit', 'units', 'customers'])
      .orderBy({ revenue: 'desc' }).first(200).execute(),
    w.SalesBySegment.select(['segmentType', 'segment', 'revenue', 'profit', 'customers'])
      .orderBy({ revenue: 'desc' }).first(200).execute(),
    w.TopCustomers.select(['wwiCustomerId', 'customer', 'category', 'buyingGroup', 'revenue', 'profit', 'orders', 'revenueRank'])
      .orderBy({ revenueRank: 'asc' }).first(10).execute(),
    w.TopStockItems.select(['wwiStockItemId', 'stockItem', 'brand', 'color', 'isChillerStock', 'units', 'revenue', 'profit', 'unitsRank'])
      .orderBy({ unitsRank: 'asc' }).first(15).execute(),
    w.Salespeople.select(['wwiEmployeeId', 'employee', 'preferredName', 'revenue', 'profit', 'orders', 'customers', 'revenueRank'])
      .orderBy({ revenueRank: 'asc' }).first(50).execute(),
  ]);

  const k = kpi[0];
  return {
    kpis: k
      ? {
          revenue: num(k.revenue),
          profit: num(k.profit),
          tax: num(k.tax),
          units: num(k.units),
          orders: num(k.orders),
          customers: num(k.customers),
          stockItems: num(k.stockItems),
          salespeople: num(k.salespeople),
          saleLines: num(k.saleLines),
          firstSaleDate: toIsoDate(k.firstSaleDate),
          lastSaleDate: toIsoDate(k.lastSaleDate),
          refreshedAt: k.refreshedAt instanceof Date ? k.refreshedAt.toISOString() : String(k.refreshedAt),
        }
      : null,
    daily: daily.map((d) => ({
      saleDate: toIsoDate(d.saleDate),
      revenue: num(d.revenue),
      profit: num(d.profit),
      units: num(d.units),
      orders: num(d.orders),
    })),
    states: states.map((s) => ({
      stateProvince: s.stateProvince,
      country: s.country,
      salesTerritory: s.salesTerritory,
      revenue: num(s.revenue),
      profit: num(s.profit),
      units: num(s.units),
      customers: num(s.customers),
    })),
    segments: segments.map((s) => ({
      segmentType: s.segmentType,
      segment: s.segment,
      revenue: num(s.revenue),
      profit: num(s.profit),
      customers: num(s.customers),
    })),
    customers: customers.map((c) => ({
      id: num(c.wwiCustomerId),
      customer: c.customer,
      category: c.category,
      buyingGroup: c.buyingGroup,
      revenue: num(c.revenue),
      profit: num(c.profit),
      orders: num(c.orders),
      rank: num(c.revenueRank),
    })),
    stockItems: items.map((i) => ({
      id: num(i.wwiStockItemId),
      stockItem: i.stockItem,
      brand: i.brand,
      color: i.color,
      isChillerStock: Boolean(i.isChillerStock),
      units: num(i.units),
      revenue: num(i.revenue),
      profit: num(i.profit),
      rank: num(i.unitsRank),
    })),
    people: people.map((p) => ({
      id: num(p.wwiEmployeeId),
      employee: p.employee,
      preferredName: p.preferredName,
      revenue: num(p.revenue),
      profit: num(p.profit),
      orders: num(p.orders),
      customers: num(p.customers),
      rank: num(p.revenueRank),
    })),
  };
}

export type DashboardState =
  | { status: 'loading' }
  | { status: 'ready'; data: DashboardData }
  | { status: 'error'; message: string };

/** Loads once on mount; `reload` retries on demand (no polling, no auto-refresh). */
export function useDashboard() {
  const [state, setState] = useState<DashboardState>({ status: 'loading' });

  const run = useCallback(() => {
    let cancelled = false;
    loadDashboard().then(
      (data) => {
        if (!cancelled) setState({ status: 'ready', data });
      },
      (error: unknown) => {
        console.error('Dashboard load failed', error);
        if (cancelled) return;
        setState({
          status: 'error',
          message:
            error instanceof Error && error.message
              ? error.message.slice(0, 300)
              : 'The warehouse could not be reached.',
        });
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => run(), [run]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    run();
  }, [run]);

  return { state, reload };
}

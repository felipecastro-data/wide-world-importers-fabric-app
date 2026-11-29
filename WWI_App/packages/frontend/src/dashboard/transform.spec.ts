import { describe, expect, it } from 'vitest';

import {
  byTerritory,
  formatCurrencyCompact,
  formatDay,
  initials,
  margin,
  num,
  toIsoDate,
  toMonthly,
} from './transform';

describe('dashboard transforms', () => {
  it('rolls daily rows up to sorted months', () => {
    const months = toMonthly([
      { saleDate: '2000-02-03', revenue: 5, profit: 1, units: 2, orders: 1 },
      { saleDate: '2000-01-31', revenue: 10, profit: 4, units: 3, orders: 2 },
      { saleDate: '2000-01-01', revenue: 20, profit: 6, units: 1, orders: 1 },
    ]);
    expect(months.map((m) => [m.key, m.label, m.revenue, m.profit, m.orders])).toEqual([
      ['2000-01', 'Jan', 30, 10, 3],
      ['2000-02', 'Feb', 5, 1, 1],
    ]);
  });

  it('rolls states up to territories ordered by revenue', () => {
    const t = byTerritory([
      { stateProvince: 'A', country: 'US', salesTerritory: 'West', revenue: 1, profit: 1, units: 1, customers: 1 },
      { stateProvince: 'B', country: 'US', salesTerritory: 'East', revenue: 5, profit: 2, units: 1, customers: 1 },
      { stateProvince: 'C', country: 'US', salesTerritory: 'West', revenue: 3, profit: 1, units: 1, customers: 1 },
    ]);
    expect(t).toEqual([
      { territory: 'East', revenue: 5, profit: 2, states: 1 },
      { territory: 'West', revenue: 4, profit: 2, states: 2 },
    ]);
  });

  it('guards margin against zero revenue', () => {
    expect(margin(0, 5)).toBe(0);
    expect(margin(200, 50)).toBe(0.25);
  });

  it('coerces GraphQL scalars and dates', () => {
    expect(num('36186702997.75')).toBe(36186702997.75);
    expect(num('oops')).toBe(0);
    expect(num(null)).toBe(0);
    expect(toIsoDate('2000-03-04T00:00:00.000Z')).toBe('2000-03-04');
    expect(toIsoDate(new Date(Date.UTC(2000, 11, 31)))).toBe('2000-12-31');
  });

  it('formats for display', () => {
    expect(formatCurrencyCompact(36_186_702_997.75)).toBe('$36.2B');
    expect(formatDay('2000-01-05')).toBe('Jan 5, 2000');
    expect(initials('Kayla Woodcock')).toBe('KW');
    expect(initials('Hudson')).toBe('H');
    expect(initials('  ')).toBe('?');
  });
});

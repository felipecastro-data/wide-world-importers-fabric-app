// Aggregate schema for connector `wwiwarehouse` (fabric-warehouse, read-only).
// Entities cover only the app.* serving tables; dbo.* is never read by the app.
import type { GraphQLBackedConnector } from '@microsoft/rayfin-connector-fabric-graphql';
import type { ConnectorConfig } from '@microsoft/rayfin-connectors';

import { KpiSummary } from './KpiSummary.js';
import { SalesBySegment } from './SalesBySegment.js';
import { SalesByState } from './SalesByState.js';
import { SalesDaily } from './SalesDaily.js';
import { SalesRep } from './SalesRep.js';
import { TopCustomers } from './TopCustomers.js';
import { TopStockItems } from './TopStockItems.js';

export { KpiSummary } from './KpiSummary.js';
export { SalesBySegment } from './SalesBySegment.js';
export { SalesByState } from './SalesByState.js';
export { SalesDaily } from './SalesDaily.js';
export { SalesRep } from './SalesRep.js';
export { TopCustomers } from './TopCustomers.js';
export { TopStockItems } from './TopStockItems.js';

export const connectorConfig = {
  connector: 'fabric-warehouse',
  operations: ['read'],
  entities: { KpiSummary, SalesBySegment, SalesByState, SalesDaily, SalesRep, TopCustomers, TopStockItems },
} as const satisfies ConnectorConfig;

export type WwiwarehouseSchema = GraphQLBackedConnector<
  { KpiSummary: typeof KpiSummary; SalesBySegment: typeof SalesBySegment; SalesByState: typeof SalesByState; SalesDaily: typeof SalesDaily; SalesRep: typeof SalesRep; TopCustomers: typeof TopCustomers; TopStockItems: typeof TopStockItems },
  typeof connectorConfig
>;

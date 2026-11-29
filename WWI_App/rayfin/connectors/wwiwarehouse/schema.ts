// Aggregate schema for connector `wwiwarehouse` (fabric-warehouse, read-only).
// Entities cover only the app.* serving tables; dbo.* is never read by the app.
import type { GraphQLBackedConnector } from '@microsoft/rayfin-connector-fabric-graphql';
import type { ConnectorConfig } from '@microsoft/rayfin-connectors';

import { KpiSummary } from './KpiSummary.js';
import { SalesBySegment } from './SalesBySegment.js';
import { SalesByState } from './SalesByState.js';
import { SalesDaily } from './SalesDaily.js';
import { Salespeople } from './Salespeople.js';
import { TopCustomers } from './TopCustomers.js';
import { TopStockItems } from './TopStockItems.js';

export { KpiSummary } from './KpiSummary.js';
export { SalesBySegment } from './SalesBySegment.js';
export { SalesByState } from './SalesByState.js';
export { SalesDaily } from './SalesDaily.js';
export { Salespeople } from './Salespeople.js';
export { TopCustomers } from './TopCustomers.js';
export { TopStockItems } from './TopStockItems.js';

export const connectorConfig = {
  connector: 'fabric-warehouse',
  operations: ['read'],
  entities: { KpiSummary, SalesBySegment, SalesByState, SalesDaily, Salespeople, TopCustomers, TopStockItems },
} as const satisfies ConnectorConfig;

export type WwiwarehouseSchema = GraphQLBackedConnector<
  { KpiSummary: typeof KpiSummary; SalesBySegment: typeof SalesBySegment; SalesByState: typeof SalesByState; SalesDaily: typeof SalesDaily; Salespeople: typeof Salespeople; TopCustomers: typeof TopCustomers; TopStockItems: typeof TopStockItems },
  typeof connectorConfig
>;

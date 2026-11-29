import { entity, decimal, int, text } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

/** Serving table app.salespeople (filled by app.usp_refresh_serving_tables).
 *  Named SalesRep, not Salespeople: the client and the GraphQL API pluralize
 *  "Salespeople" differently, so its query field was not found. */
@entity()
export class SalesRep extends Source({ schema: 'app', table: 'salespeople', primaryKey: ['wwiEmployeeId'] }) {
  @int({ column: 'WWIEmployeeID' }) wwiEmployeeId!: number;
  @text({ column: 'Employee', max: 50 }) employee!: string;
  @text({ column: 'PreferredName', max: 50 }) preferredName!: string;
  @decimal({ column: 'Revenue', precision: 19, scale: 2 }) revenue!: number;
  @decimal({ column: 'Profit', precision: 19, scale: 2 }) profit!: number;
  @int({ column: 'Orders' }) orders!: number;
  @int({ column: 'Customers' }) customers!: number;
  @int({ column: 'RevenueRank' }) revenueRank!: number;
}

import { entity, date, decimal, int } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

/** Serving table app.sales_daily (filled by app.usp_refresh_serving_tables). */
@entity()
export class SalesDaily extends Source({ schema: 'app', table: 'sales_daily', primaryKey: ['saleDate'] }) {
  @date({ column: 'SaleDate' }) saleDate!: Date;
  @decimal({ column: 'Revenue', precision: 19, scale: 2 }) revenue!: number;
  @decimal({ column: 'Profit', precision: 19, scale: 2 }) profit!: number;
  @int({ column: 'Units' }) units!: number;
  @int({ column: 'Orders' }) orders!: number;
}

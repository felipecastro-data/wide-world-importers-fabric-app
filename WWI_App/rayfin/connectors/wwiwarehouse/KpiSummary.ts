import { entity, date, decimal, int } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

/** Serving table app.kpi_summary (filled by app.usp_refresh_serving_tables). */
@entity()
export class KpiSummary extends Source({ schema: 'app', table: 'kpi_summary', primaryKey: ['kpiId'] }) {
  @int({ column: 'KpiId' }) kpiId!: number;
  @decimal({ column: 'Revenue', precision: 19, scale: 2 }) revenue!: number;
  @decimal({ column: 'Profit', precision: 19, scale: 2 }) profit!: number;
  @decimal({ column: 'Tax', precision: 19, scale: 2 }) tax!: number;
  @int({ column: 'Units' }) units!: number;
  @int({ column: 'Orders' }) orders!: number;
  @int({ column: 'Customers' }) customers!: number;
  @int({ column: 'StockItems' }) stockItems!: number;
  @int({ column: 'Salespeople' }) salespeople!: number;
  @int({ column: 'SaleLines' }) saleLines!: number;
  @date({ column: 'FirstSaleDate' }) firstSaleDate!: Date;
  @date({ column: 'LastSaleDate' }) lastSaleDate!: Date;
  @date({ column: 'RefreshedAt' }) refreshedAt!: Date;
}

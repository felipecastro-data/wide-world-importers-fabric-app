import { entity, decimal, int, text } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

/** Serving table app.sales_by_state (filled by app.usp_refresh_serving_tables). */
@entity()
export class SalesByState extends Source({ schema: 'app', table: 'sales_by_state', primaryKey: ['stateProvince'] }) {
  @text({ column: 'StateProvince', max: 100 }) stateProvince!: string;
  @text({ column: 'Country', max: 60 }) country!: string;
  @text({ column: 'SalesTerritory', max: 50 }) salesTerritory!: string;
  @decimal({ column: 'Revenue', precision: 19, scale: 2 }) revenue!: number;
  @decimal({ column: 'Profit', precision: 19, scale: 2 }) profit!: number;
  @int({ column: 'Units' }) units!: number;
  @int({ column: 'Customers' }) customers!: number;
}

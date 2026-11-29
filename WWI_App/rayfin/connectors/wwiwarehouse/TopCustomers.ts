import { entity, decimal, int, text } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

/** Serving table app.top_customers (filled by app.usp_refresh_serving_tables). */
@entity()
export class TopCustomers extends Source({ schema: 'app', table: 'top_customers', primaryKey: ['wwiCustomerId'] }) {
  @int({ column: 'WWICustomerID' }) wwiCustomerId!: number;
  @text({ column: 'Customer', max: 100 }) customer!: string;
  @text({ column: 'Category', max: 50 }) category!: string;
  @text({ column: 'BuyingGroup', max: 50 }) buyingGroup!: string;
  @decimal({ column: 'Revenue', precision: 19, scale: 2 }) revenue!: number;
  @decimal({ column: 'Profit', precision: 19, scale: 2 }) profit!: number;
  @int({ column: 'Orders' }) orders!: number;
  @int({ column: 'RevenueRank' }) revenueRank!: number;
}

import { entity, boolean, decimal, int, text } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

/** Serving table app.top_stock_items (filled by app.usp_refresh_serving_tables). */
@entity()
export class TopStockItems extends Source({ schema: 'app', table: 'top_stock_items', primaryKey: ['wwiStockItemId'] }) {
  @int({ column: 'WWIStockItemID' }) wwiStockItemId!: number;
  @text({ column: 'StockItem', max: 100 }) stockItem!: string;
  @text({ column: 'Brand', max: 50 }) brand!: string;
  @text({ column: 'Color', max: 20 }) color!: string;
  @boolean({ column: 'IsChillerStock' }) isChillerStock!: boolean;
  @int({ column: 'Units' }) units!: number;
  @decimal({ column: 'Revenue', precision: 19, scale: 2 }) revenue!: number;
  @decimal({ column: 'Profit', precision: 19, scale: 2 }) profit!: number;
  @int({ column: 'UnitsRank' }) unitsRank!: number;
}

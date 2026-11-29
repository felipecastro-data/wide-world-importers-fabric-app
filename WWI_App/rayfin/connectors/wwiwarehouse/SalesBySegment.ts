import { entity, decimal, int, text } from '@microsoft/rayfin-core';
import { Source } from '@microsoft/rayfin-connectors';

/** Serving table app.sales_by_segment (filled by app.usp_refresh_serving_tables). */
@entity()
export class SalesBySegment extends Source({ schema: 'app', table: 'sales_by_segment', primaryKey: ['segmentType', 'segment'] }) {
  @text({ column: 'SegmentType', max: 20 }) segmentType!: string;
  @text({ column: 'Segment', max: 50 }) segment!: string;
  @decimal({ column: 'Revenue', precision: 19, scale: 2 }) revenue!: number;
  @decimal({ column: 'Profit', precision: 19, scale: 2 }) profit!: number;
  @int({ column: 'Customers' }) customers!: number;
}

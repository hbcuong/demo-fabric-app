import type { ColumnMetadataMap } from '@/lib/to-data-table';

import byCategoryDax from './by-category.dax?raw';
import byMonthDax from './by-month.dax?raw';
import byRegionDax from './by-region.dax?raw';
import filterCategoriesDax from './filter-categories.dax?raw';
import filterRegionsDax from './filter-regions.dax?raw';
import filterYearsDax from './filter-years.dax?raw';
import kpisDax from './kpis.dax?raw';
import topProductsDax from './top-products.dax?raw';
import topResellersDax from './top-resellers.dax?raw';

/** Connector name declared in rayfin/rayfin.yml. */
export const CONNECTION = 'resellersalesmodel';

export interface DashboardFilters {
  year?: number;
  country?: string;
  category?: string;
}

const dax = (value: string) => `"${value.replaceAll('"', '""')}"`;

/** Builds the `, TREATAS(...)` filter arguments inserted at `__FILTERS__`. */
function filterArgs(f: DashboardFilters): string {
  const args: string[] = [];
  if (f.year !== undefined) args.push(`TREATAS({${Number(f.year)}}, 'Date'[Year])`);
  if (f.country) args.push(`TREATAS({${dax(f.country)}}, 'Region'[Country])`);
  if (f.category) args.push(`TREATAS({${dax(f.category)}}, 'Product'[Category])`);
  return args.map((a) => `,\n    ${a}`).join('');
}

const withFilters = (template: string, f: DashboardFilters) =>
  template.replace('__FILTERS__', filterArgs(f));

export const queries = {
  kpis: (f: DashboardFilters) => withFilters(kpisDax, f),
  byMonth: (f: DashboardFilters) => withFilters(byMonthDax, f),
  byRegion: (f: DashboardFilters) => withFilters(byRegionDax, f),
  byCategory: (f: DashboardFilters) => withFilters(byCategoryDax, f),
  topResellers: (f: DashboardFilters) => withFilters(topResellersDax, f),
  topProducts: (f: DashboardFilters) => withFilters(topProductsDax, f),
};

export const filterQueries = {
  years: filterYearsDax,
  regions: filterRegionsDax,
  categories: filterCategoriesDax,
};

const USD = '$#,0';
const PCT = '0.00%';

export const columnMetadata: ColumnMetadataMap = {
  'Date[Year]': { name: 'Year', displayName: 'Năm' },
  'Date[Monthkey]': { name: 'Monthkey', displayName: 'Thứ tự tháng' },
  'Date[Month]': { name: 'Month', displayName: 'Tháng' },
  'Region[Country]': { name: 'Country', displayName: 'Khu vực' },
  'Product[Category]': { name: 'Category', displayName: 'Nhóm sản phẩm' },
  'Product[Product]': { name: 'Product', displayName: 'Sản phẩm' },
  'Reseller[Reseller]': { name: 'Reseller', displayName: 'Đại lý' },
  '[Revenue]': { name: 'Revenue', displayName: 'Doanh thu', format: USD },
  '[Profit]': { name: 'Profit', displayName: 'Lợi nhuận', format: USD },
  '[Margin]': { name: 'Margin', displayName: 'Biên %', format: PCT },
  '[Orders]': { name: 'Orders', displayName: 'Số đơn', format: '#,0' },
  '[PY Revenue]': { name: 'PYRevenue', displayName: 'Doanh thu năm trước', format: USD },
  '[PY Profit]': { name: 'PYProfit', displayName: 'Lợi nhuận năm trước', format: USD },
  '[PY Margin]': { name: 'PYMargin', displayName: 'Biên % năm trước', format: PCT },
  '[PY Orders]': { name: 'PYOrders', displayName: 'Số đơn năm trước', format: '#,0' },
  '[Units]': { name: 'Units', displayName: 'Số lượng', format: '#,0' },
};

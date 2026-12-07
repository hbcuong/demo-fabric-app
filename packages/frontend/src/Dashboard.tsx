import { DataGrid } from '@microsoft/fabric-datagrid';
import {
  VegaVisual,
  useCssTheme,
  type VisualizationSpec,
} from '@microsoft/fabric-visuals';
import type { DataTable } from '@microsoft/fabric-visuals-core';
import { RefreshCw } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

import { useDaxTable, type DaxTableState } from '@/hooks/use-dax-table';
import {
  columnMetadata,
  filterQueries,
  queries,
  type DashboardFilters,
} from '@/queries/dashboard';

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const int = new Intl.NumberFormat('en-US');
const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

const SCHEMA = 'https://vega.github.io/schema/vega-lite/v6.json';

function Region({
  state,
  height,
  children,
}: {
  state: DaxTableState;
  height: number;
  children: (table: DataTable) => ReactNode;
}) {
  if (state.errorMessage) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-200 rounded-lg border border-destructive p-400 text-300 text-destructive"
        style={{ minHeight: height }}
      >
        <p>Không tải được dữ liệu: {state.errorMessage}</p>
        <button
          type="button"
          onClick={() => void state.refetch()}
          className="inline-flex items-center gap-100 rounded-md border border-border px-300 py-100 text-200 text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
        >
          <RefreshCw className="icon-size-200" aria-hidden /> Thử lại
        </button>
      </div>
    );
  }
  if (!state.table) {
    return (
      <div
        role="status"
        className="animate-pulse rounded-lg bg-muted"
        style={{ height }}
        aria-label="Đang tải"
      />
    );
  }
  return <>{children(state.table)}</>;
}

function cell(table: DataTable, name: string): unknown {
  const i = table.columns.findIndex((c) => c.name === name);
  return i >= 0 ? table.rows[0]?.[i] : undefined;
}
const num = (v: unknown): number | undefined =>
  typeof v === 'number' ? v : undefined;

function Kpi({
  label,
  value,
  previous,
  mode,
  hasYear,
}: {
  label: string;
  value: number | undefined;
  previous: number | undefined;
  mode: 'usd' | 'int' | 'pct';
  hasYear: boolean;
}) {
  const fmt = (v: number) =>
    mode === 'usd' ? usd.format(v) : mode === 'int' ? int.format(v) : pct(v);

  let change: ReactNode = (
    <span className="text-muted-foreground">Chọn một năm để so sánh</span>
  );
  if (hasYear) {
    if (value === undefined || previous === undefined) {
      change = <span className="text-muted-foreground">Không có dữ liệu năm trước</span>;
    } else {
      // Margin is a ratio: show the difference in percentage points.
      const delta =
        mode === 'pct'
          ? `${((value - previous) * 100).toFixed(2)} đ.%`
          : previous === 0
            ? '—'
            : `${(((value - previous) / Math.abs(previous)) * 100).toFixed(1)}%`;
      const up = value >= previous;
      change = (
        <span className={up ? 'text-emerald-700 dark:text-emerald-400' : 'text-destructive'}>
          {up ? '▲' : '▼'} {delta}{' '}
          <span className="text-muted-foreground">so với {fmt(previous)} năm trước</span>
        </span>
      );
    }
  }

  return (
    <div className="flex flex-col gap-100 rounded-lg border border-border bg-card p-400">
      <span className="text-200 font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="font-numeric text-hero-800 leading-hero-800 font-semibold">
        {value === undefined ? '—' : fmt(value)}
      </span>
      <span className="text-200">{change}</span>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  disabled?: boolean;
}) {
  return (
    <label className="flex flex-col gap-100 text-200 text-muted-foreground">
      {label}
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-44 rounded-md border border-input bg-card px-300 py-200-nudge text-300 text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
      >
        <option value="">Tất cả</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

const columnValues = (t: DataTable | undefined, name: string): string[] => {
  if (!t) return [];
  const i = t.columns.findIndex((c) => c.name === name);
  return t.rows
    .map((r) => r[i])
    .filter((v): v is string | number => v !== null && v !== undefined && v !== '')
    .map(String);
};

export function Dashboard() {
  const theme = useCssTheme();
  const [year, setYear] = useState('');
  const [country, setCountry] = useState('');
  const [category, setCategory] = useState('');

  const filters = useMemo<DashboardFilters>(
    () => ({
      year: year ? Number(year) : undefined,
      country: country || undefined,
      category: category || undefined,
    }),
    [year, country, category]
  );

  const years = useDaxTable(filterQueries.years, columnMetadata);
  const regions = useDaxTable(filterQueries.regions, columnMetadata);
  const categories = useDaxTable(filterQueries.categories, columnMetadata);

  const kpis = useDaxTable(useMemo(() => queries.kpis(filters), [filters]), columnMetadata);
  const byMonth = useDaxTable(useMemo(() => queries.byMonth(filters), [filters]), columnMetadata);
  const byRegion = useDaxTable(useMemo(() => queries.byRegion(filters), [filters]), columnMetadata);
  const byCategory = useDaxTable(useMemo(() => queries.byCategory(filters), [filters]), columnMetadata);
  const topResellers = useDaxTable(useMemo(() => queries.topResellers(filters), [filters]), columnMetadata);
  const topProducts = useDaxTable(useMemo(() => queries.topProducts(filters), [filters]), columnMetadata);

  const monthTable = useMemo<DataTable | undefined>(() => {
    const t = byMonth.table;
    if (!t) return undefined;
    const yi = t.columns.findIndex((c) => c.name === 'Year');
    const mi = t.columns.findIndex((c) => c.name === 'Month');
    return {
      columns: [...t.columns, { name: 'Period', displayName: 'Tháng' }],
      rows: t.rows.map((r) => [...r, `${String(r[mi])} ${String(r[yi])}`]),
    };
  }, [byMonth.table]);

  const monthSpec: VisualizationSpec = {
    $schema: SCHEMA,
    mark: { type: 'bar', color: 'var(--color-brand)' },
    encoding: {
      x: { field: 'Period', type: 'ordinal', sort: null, axis: { labelAngle: -45 } },
      y: { field: 'Revenue', type: 'quantitative' },
    },
  };
  const barSpec = (field: string): VisualizationSpec => ({
    $schema: SCHEMA,
    mark: { type: 'bar', color: 'var(--color-brand)' },
    encoding: {
      y: { field, type: 'nominal', sort: '-x' },
      x: { field: 'Revenue', type: 'quantitative' },
    },
  });

  const hasYear = year !== '';
  const k = kpis.table;
  const kv = (n: string) => (k ? num(cell(k, n)) : undefined);

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-500 p-500">
      <header className="flex flex-wrap items-end justify-between gap-400">
        <div>
          <h1 className="font-heading text-hero-700 leading-hero-700 font-semibold">
            Doanh số kênh đại lý
          </h1>
          <p className="text-300 text-muted-foreground">
            Nguồn: mô hình ngữ nghĩa Power BI (connector resellersalesmodel)
          </p>
        </div>
        <div className="flex flex-wrap gap-400">
          <FilterSelect
            label="Năm"
            value={year}
            onChange={setYear}
            options={columnValues(years.table, 'Year')}
            disabled={!years.table}
          />
          <FilterSelect
            label="Khu vực"
            value={country}
            onChange={setCountry}
            options={columnValues(regions.table, 'Country')}
            disabled={!regions.table}
          />
          <FilterSelect
            label="Nhóm sản phẩm"
            value={category}
            onChange={setCategory}
            options={columnValues(categories.table, 'Category')}
            disabled={!categories.table}
          />
        </div>
      </header>

      {(years.errorMessage || regions.errorMessage || categories.errorMessage) && (
        <p role="alert" className="text-200 text-destructive">
          Không tải được danh sách bộ lọc:{' '}
          {years.errorMessage ?? regions.errorMessage ?? categories.errorMessage}
        </p>
      )}

      <section aria-label="Chỉ số chính">
        <Region state={kpis} height={140}>
          {() => (
            <div className="grid grid-cols-1 gap-400 sm:grid-cols-2 xl:grid-cols-4">
              <Kpi label="Doanh thu" mode="usd" hasYear={hasYear} value={kv('Revenue')} previous={kv('PYRevenue')} />
              <Kpi label="Lợi nhuận" mode="usd" hasYear={hasYear} value={kv('Profit')} previous={kv('PYProfit')} />
              <Kpi label="Biên lợi nhuận" mode="pct" hasYear={hasYear} value={kv('Margin')} previous={kv('PYMargin')} />
              <Kpi label="Số đơn" mode="int" hasYear={hasYear} value={kv('Orders')} previous={kv('PYOrders')} />
            </div>
          )}
        </Region>
      </section>

      <section className="grid grid-cols-1 gap-400 xl:grid-cols-3">
        <div className="xl:col-span-3">
          <Region state={{ ...byMonth, table: monthTable }} height={360}>
            {(t) => (
              <VegaVisual
                spec={monthSpec}
                data={t}
                theme={theme}
                style={{ height: 360 }}
                header={{ title: 'Doanh thu theo tháng' }}
              />
            )}
          </Region>
        </div>
        <div className="xl:col-span-2">
          <Region state={byRegion} height={340}>
            {(t) => (
              <VegaVisual
                spec={barSpec('Country')}
                data={t}
                theme={theme}
                style={{ height: 340 }}
                header={{ title: 'Doanh thu theo khu vực' }}
              />
            )}
          </Region>
        </div>
        <Region state={byCategory} height={340}>
          {(t) => (
            <VegaVisual
              spec={barSpec('Category')}
              data={t}
              theme={theme}
              style={{ height: 340 }}
              header={{ title: 'Doanh thu theo nhóm sản phẩm' }}
            />
          )}
        </Region>
      </section>

      <section className="grid grid-cols-1 gap-400 xl:grid-cols-2">
        <Region state={topResellers} height={520}>
          {(t) => (
            <div style={{ height: 520 }}>
              <DataGrid data={t} theme={theme} header={{ title: 'Top 20 đại lý' }} />
            </div>
          )}
        </Region>
        <Region state={topProducts} height={520}>
          {(t) => (
            <div style={{ height: 520 }}>
              <DataGrid data={t} theme={theme} header={{ title: 'Top 20 sản phẩm' }} />
            </div>
          )}
        </Region>
      </section>
    </main>
  );
}

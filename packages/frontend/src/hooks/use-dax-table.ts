import type { DataTable } from '@microsoft/fabric-visuals-core';
import { useMemo } from 'react';

import { useSemanticModelQuery } from '@/hooks/use-semantic-model-query';
import { toDataTable, type ColumnMetadataMap } from '@/lib/to-data-table';
import { CONNECTION } from '@/queries/dashboard';

export interface DaxTableState {
  table: DataTable | undefined;
  isLoading: boolean;
  errorMessage: string | undefined;
  refetch: () => Promise<void>;
}

/** Runs one DAX query and returns a DataTable only for a successful result. */
export function useDaxTable(
  query: string,
  metadata: ColumnMetadataMap
): DaxTableState {
  const { data, isLoading, error, refetch } = useSemanticModelQuery({
    connection: CONNECTION,
    query,
  });

  const table = useMemo(
    () =>
      data?.status === 'success' ? toDataTable(data.table, metadata) : undefined,
    [data, metadata]
  );

  const errorMessage =
    error?.message ??
    (data?.status === 'error' ? data.error.message : undefined);

  return { table, isLoading, errorMessage, refetch };
}

import { useQuery } from '@tanstack/react-query';
import { fetchTenantRows } from '../api/analytics.api';
import type { RowData } from '../types/analytics.types';

export function useTenantRows(tenantId: string) {
  return useQuery<RowData[], Error>({
    queryKey: ['tenant-rows', tenantId],
    queryFn: ({ signal }) => fetchTenantRows(tenantId, signal),
    staleTime: Infinity, // live updates come via the WS stream, not refetch
  });
}

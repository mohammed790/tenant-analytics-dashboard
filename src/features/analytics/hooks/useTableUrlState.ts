import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { SortRule, ColumnFilter, RowDataKey } from '../types/analytics.types';

// ── Serialization helpers ─────────────────────────────────────────────────────

const SORT_SEPARATOR = ',';
const SORT_FIELD_SEPARATOR = ':';

/**
 * Serialize sort rules → "name:asc:1,region:desc:2"
 */
export function serializeSortRules(rules: SortRule[]): string {
  if (rules.length === 0) return '';
  return [...rules]
    .sort((a, b) => a.priority - b.priority)
    .map((r) => `${r.columnId}${SORT_FIELD_SEPARATOR}${r.direction}${SORT_FIELD_SEPARATOR}${r.priority}`)
    .join(SORT_SEPARATOR);
}

/**
 * Parse "name:asc:1,region:desc:2" → SortRule[]
 */
export function parseSortRules(raw: string): SortRule[] {
  if (!raw.trim()) return [];

  const VALID_DIRECTIONS = new Set(['asc', 'desc']);

  return raw
    .split(SORT_SEPARATOR)
    .flatMap((segment) => {
      const parts = segment.trim().split(SORT_FIELD_SEPARATOR);
      if (parts.length !== 3) return [];
      const [columnId, direction, priorityStr] = parts;
      const priority = Number(priorityStr);
      if (!columnId || !VALID_DIRECTIONS.has(direction) || !Number.isFinite(priority)) return [];
      return [
        {
          columnId: columnId as RowDataKey,
          direction: direction as 'asc' | 'desc',
          priority,
        },
      ];
    });
}

const FILTER_SEPARATOR = '|';
const FILTER_FIELD_SEPARATOR = ':';

/**
 * Serialize filters → "status:active|region:us-east"
 */
export function serializeFilters(filters: ColumnFilter[]): string {
  if (filters.length === 0) return '';
  return filters
    .filter((f) => f.value.trim() !== '')
    .map((f) => `${f.columnId}${FILTER_FIELD_SEPARATOR}${encodeURIComponent(f.value)}`)
    .join(FILTER_SEPARATOR);
}

/**
 * Parse "status:active|region:us-east" → ColumnFilter[]
 */
export function parseFilters(raw: string): ColumnFilter[] {
  if (!raw.trim()) return [];
  return raw
    .split(FILTER_SEPARATOR)
    .flatMap((segment) => {
      const idx = segment.indexOf(FILTER_FIELD_SEPARATOR);
      if (idx === -1) return [];
      const columnId = segment.slice(0, idx).trim() as RowDataKey;
      const value = decodeURIComponent(segment.slice(idx + 1));
      if (!columnId || !value) return [];
      return [{ columnId, value }];
    });
}

// ── URL state interface ───────────────────────────────────────────────────────

export interface TableUrlState {
  sortRules: SortRule[];
  filters: ColumnFilter[];
  tenantId: string;
  role: string;
}

export interface UseTableUrlStateReturn {
  state: TableUrlState;
  setSortRules: (rules: SortRule[]) => void;
  setFilters: (filters: ColumnFilter[]) => void;
  setTenantId: (id: string) => void;
  setRole: (role: string) => void;
}

// ── Hook ──────────────────────────────────────────────────────────────────────

const DEFAULT_TENANT = 'tenant-alpha';
const DEFAULT_ROLE = 'admin';

export function useTableUrlState(): UseTableUrlStateReturn {
  const [searchParams, setSearchParams] = useSearchParams();

  // Stable parse on each render from the current URL
  const sortRules = parseSortRules(searchParams.get('sort') ?? '');
  const filters = parseFilters(searchParams.get('filters') ?? '');
  const tenantId = searchParams.get('tenant') ?? DEFAULT_TENANT;
  const role = searchParams.get('role') ?? DEFAULT_ROLE;

  // Use replaceState so navigation history stays clean
  const updateParams = useCallback(
    (updates: Record<string, string>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(updates)) {
            if (value === '') {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const setSortRules = useCallback(
    (rules: SortRule[]) => updateParams({ sort: serializeSortRules(rules) }),
    [updateParams],
  );

  const setFilters = useCallback(
    (f: ColumnFilter[]) => updateParams({ filters: serializeFilters(f) }),
    [updateParams],
  );

  const setTenantId = useCallback(
    (id: string) => updateParams({ tenant: id }),
    [updateParams],
  );

  const setRole = useCallback(
    (r: string) => updateParams({ role: r }),
    [updateParams],
  );

  return {
    state: { sortRules, filters, tenantId, role },
    setSortRules,
    setFilters,
    setTenantId,
    setRole,
  };
}

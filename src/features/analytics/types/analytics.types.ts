// ── Tenant ────────────────────────────────────────────────────────────────────

export interface Tenant {
  id: string;
  name: string;
}

// ── Row data ──────────────────────────────────────────────────────────────────

export type RowStatus = 'active' | 'inactive' | 'pending';

export interface RowData {
  id: string;
  name: string;
  status: RowStatus;
  region: string;
  revenue: number;
  lastActive: string; // ISO-8601 date string
  owner: string;
}

export type RowDataKey = keyof RowData;

// ── Sorting ───────────────────────────────────────────────────────────────────

export type SortDirection = 'asc' | 'desc';

export interface SortRule {
  columnId: RowDataKey;
  direction: SortDirection;
  priority: number; // 1-indexed; lower = applied first
}

/** Pure multi-column sort – stable, O(n log n) */
export function applySort(rows: RowData[], rules: SortRule[]): RowData[] {
  if (rules.length === 0) return rows;

  const sorted = [...rules].sort((a, b) => a.priority - b.priority);

  return [...rows].sort((a, b) => {
    for (const rule of sorted) {
      const av = a[rule.columnId];
      const bv = b[rule.columnId];
      let cmp = 0;
      if (typeof av === 'number' && typeof bv === 'number') {
        cmp = av - bv;
      } else {
        cmp = String(av).localeCompare(String(bv));
      }
      if (cmp !== 0) return rule.direction === 'asc' ? cmp : -cmp;
    }
    return 0;
  });
}

// ── Filtering ─────────────────────────────────────────────────────────────────

export interface ColumnFilter {
  columnId: RowDataKey;
  value: string;
}

/** Pure column filter – case-insensitive substring match */
export function applyFilters(rows: RowData[], filters: ColumnFilter[]): RowData[] {
  if (filters.length === 0) return rows;
  const active = filters.filter((f) => f.value.trim() !== '');
  if (active.length === 0) return rows;
  return rows.filter((row) =>
    active.every((f) =>
      String(row[f.columnId]).toLowerCase().includes(f.value.toLowerCase()),
    ),
  );
}

// ── RBAC ──────────────────────────────────────────────────────────────────────

export type UserRole = 'admin' | 'manager' | 'viewer';

export interface RoleConfig {
  visibleColumns: RowDataKey[];
}

export interface RBACConfig {
  roles: Record<UserRole, RoleConfig>;
}

// ── WebSocket stream ──────────────────────────────────────────────────────────

export type ConnectionStatus = 'connected' | 'reconnecting' | 'stale' | 'closed';

export interface RowUpdateEvent {
  tenantId: string;
  row: Partial<RowData> & { id: string };
}

export interface StreamState {
  status: ConnectionStatus;
  attempt: number; // 0 = first connect; 1-5 = retries
}

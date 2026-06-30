import type { RBACConfig, UserRole, RowDataKey } from '../types/analytics.types';

// ── Config object — no if/switch on role anywhere ────────────────────────────

export const rbacConfig: RBACConfig = {
  roles: {
    admin: {
      visibleColumns: ['id', 'name', 'status', 'region', 'revenue', 'lastActive', 'owner'],
    },
    manager: {
      visibleColumns: ['id', 'name', 'status', 'region', 'revenue', 'lastActive'],
    },
    viewer: {
      visibleColumns: ['id', 'name', 'status', 'region'],
    },
  },
};

/**
 * Pure function — returns the intersection of allColumns and the columns
 * configured for the given role, preserving the order of allColumns.
 * Zero conditionals on role identity; all logic driven by the config object.
 */
export function resolveVisibleColumns(
  config: RBACConfig,
  role: UserRole,
  allColumns: RowDataKey[],
): RowDataKey[] {
  const allowed = new Set<string>(config.roles[role].visibleColumns);
  return allColumns.filter((col) => allowed.has(col));
}

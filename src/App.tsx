import { useMemo } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryProvider } from './app/providers/QueryProvider';
import { TenantSwitcher } from './features/analytics/components/TenantSwitcher';
import { DataTable } from './features/analytics/components/DataTable';
import { StaleBanner } from './features/analytics/components/StaleBanner';
import { useTenantRows } from './features/analytics/hooks/useTenantRows';
import { useRowStream } from './features/analytics/hooks/useRowStream';
import { useTableUrlState } from './features/analytics/hooks/useTableUrlState';
import { rbacConfig, resolveVisibleColumns } from './features/analytics/rbac/rbac.config';
import type { UserRole } from './features/analytics/types/analytics.types';
import { TENANTS } from './mocks/tenants';
import './index.css';

const ALL_COLUMN_KEYS = ['id', 'name', 'status', 'region', 'revenue', 'lastActive', 'owner'] as const;
const ROLES: UserRole[] = ['admin', 'manager', 'viewer'];

// ── Inner dashboard (inside BrowserRouter) ────────────────────────────────────

function Dashboard() {
  const { state, setTenantId, setRole, setSortRules, setFilters } = useTableUrlState();
  const { tenantId, role, sortRules, filters } = state;

  const { data: rows = [], isLoading, isError } = useTenantRows(tenantId);
  const { status, attempt, killConnection } = useRowStream(tenantId);

  const visibleColumns = useMemo(
    () => resolveVisibleColumns(rbacConfig, role as UserRole, [...ALL_COLUMN_KEYS]),
    [role],
  );

  const activeTenant = TENANTS.find((t) => t.id === tenantId) ?? TENANTS[0];

  return (
    <div className="app-shell">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="app-header">
        <div className="app-header__brand">
          <span className="app-header__logo">◈</span>
          <span className="app-header__title">TenantView</span>
        </div>

        <div className="app-header__controls">
          {/* Role switcher */}
          <label htmlFor="role-select" className="control-label">
            Role
          </label>
          <select
            id="role-select"
            className="role-select"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r.charAt(0).toUpperCase() + r.slice(1)}
              </option>
            ))}
          </select>

          {/* Stream status indicator */}
          <span
            className={`stream-dot stream-dot--${status}`}
            title={`Stream: ${status}`}
            aria-label={`Stream status: ${status}`}
          />

          {/* Kill button for testing reconnect */}
          <button
            id="kill-connection-btn"
            className="btn btn--danger btn--sm"
            onClick={killConnection}
            disabled={status === 'stale'}
            title="Simulate dropped connection"
          >
            Kill WS
          </button>
        </div>
      </header>

      {/* ── Stale banner ───────────────────────────────────────────────── */}
      <StaleBanner status={status} attempt={attempt} />

      {/* ── Tenant switcher ────────────────────────────────────────────── */}
      <div className="app-toolbar">
        <TenantSwitcher tenantId={tenantId} onSelect={setTenantId} />
        <span className="tenant-badge">{activeTenant.name}</span>
      </div>

      {/* ── Main content ───────────────────────────────────────────────── */}
      <main className="app-main">
        {isLoading && (
          <div className="loading-state" role="status" aria-label="Loading rows">
            <div className="spinner" />
            <p>Loading {activeTenant.name} data…</p>
          </div>
        )}

        {isError && (
          <div className="error-state" role="alert">
            <p>Failed to load data. Check console for details.</p>
          </div>
        )}

        {!isLoading && !isError && (
          <DataTable
            rows={rows}
            visibleColumns={visibleColumns}
            sortRules={sortRules}
            filters={filters}
            onSortChange={setSortRules}
            onFiltersChange={setFilters}
          />
        )}
      </main>
    </div>
  );
}

// ── Root ──────────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <BrowserRouter>
      <QueryProvider>
        <Dashboard />
      </QueryProvider>
    </BrowserRouter>
  );
}

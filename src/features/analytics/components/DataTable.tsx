import React, { useRef, useMemo, useCallback, memo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { RowData, RowDataKey, SortRule, ColumnFilter, SortDirection } from '../types/analytics.types';
import { applySort, applyFilters } from '../types/analytics.types';

// ── Column definitions ────────────────────────────────────────────────────────

interface ColumnDef {
  key: RowDataKey;
  label: string;
  width: string;
  align?: 'left' | 'right' | 'center';
  format?: (value: RowData[RowDataKey]) => string;
}

const ALL_COLUMNS: ColumnDef[] = [
  { key: 'id', label: 'ID', width: '160px' },
  { key: 'name', label: 'Name', width: '1fr' },
  { key: 'status', label: 'Status', width: '100px', align: 'center' },
  { key: 'region', label: 'Region', width: '120px' },
  {
    key: 'revenue',
    label: 'Revenue',
    width: '130px',
    align: 'right',
    format: (v) =>
      new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(
        v as number,
      ),
  },
  { key: 'lastActive', label: 'Last Active', width: '120px', align: 'center' },
  { key: 'owner', label: 'Owner', width: '140px' },
];

// ── Sub-components ────────────────────────────────────────────────────────────

interface StatusBadgeProps {
  status: RowData['status'];
}
const StatusBadge = memo(function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`status-badge status-badge--${status}`}>{status}</span>;
});

interface DataRowProps {
  row: RowData;
  columns: ColumnDef[];
  style: React.CSSProperties;
  index: number;
}

const DataRow = memo(function DataRow({ row, columns, style, index }: DataRowProps) {
  return (
    <div
      className={`dt-row ${index % 2 === 0 ? 'dt-row--even' : 'dt-row--odd'}`}
      style={style}
      role="row"
    >
      {columns.map((col) => {
        const value = row[col.key];
        return (
          <div
            key={col.key}
            className={`dt-cell dt-cell--${col.align ?? 'left'}`}
            style={{ width: col.width }}
            role="gridcell"
          >
            {col.key === 'status' ? (
              <StatusBadge status={value as RowData['status']} />
            ) : col.format ? (
              col.format(value)
            ) : (
              String(value)
            )}
          </div>
        );
      })}
    </div>
  );
});

// ── Sort header toggle logic ───────────────────────────────────────────────────

function toggleSortRule(
  rules: SortRule[],
  columnId: RowDataKey,
): SortRule[] {
  const existing = rules.find((r) => r.columnId === columnId);

  if (!existing) {
    // Add as lowest priority
    const nextPriority = rules.length + 1;
    return [...rules, { columnId, direction: 'asc', priority: nextPriority }];
  }

  if (existing.direction === 'asc') {
    // Flip to desc
    return rules.map((r) => (r.columnId === columnId ? { ...r, direction: 'desc' as SortDirection } : r));
  }

  // Remove and re-number remaining priorities
  const filtered = rules.filter((r) => r.columnId !== columnId);
  return filtered.map((r, i) => ({ ...r, priority: i + 1 }));
}

// ── Main DataTable ────────────────────────────────────────────────────────────

const ROW_HEIGHT = 44;

interface DataTableProps {
  rows: RowData[];
  visibleColumns: RowDataKey[];
  sortRules: SortRule[];
  filters: ColumnFilter[];
  onSortChange: (rules: SortRule[]) => void;
  onFiltersChange: (filters: ColumnFilter[]) => void;
}

export function DataTable({
  rows,
  visibleColumns,
  sortRules,
  filters,
  onSortChange,
  onFiltersChange,
}: DataTableProps) {
  const parentRef = useRef<HTMLDivElement>(null);

  // Restrict column defs to what RBAC allows, preserving ALL_COLUMNS order
  const columns = useMemo(
    () => ALL_COLUMNS.filter((col) => visibleColumns.includes(col.key)),
    [visibleColumns],
  );

  // Build a stable grid-template-columns string
  const gridTemplate = useMemo(
    () => columns.map((c) => c.width).join(' '),
    [columns],
  );

  // Apply filters then sort
  const processedRows = useMemo(
    () => applySort(applyFilters(rows, filters), sortRules),
    [rows, filters, sortRules],
  );

  const virtualizer = useVirtualizer({
    count: processedRows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
  });

  const virtualItems = virtualizer.getVirtualItems();

  const handleHeaderClick = useCallback(
    (columnId: RowDataKey) => {
      onSortChange(toggleSortRule(sortRules, columnId));
    },
    [sortRules, onSortChange],
  );

  const handleFilterChange = useCallback(
    (columnId: RowDataKey, value: string) => {
      const existing = filters.find((f) => f.columnId === columnId);
      if (existing) {
        onFiltersChange(
          filters.map((f) => (f.columnId === columnId ? { ...f, value } : f)),
        );
      } else {
        onFiltersChange([...filters, { columnId, value }]);
      }
    },
    [filters, onFiltersChange],
  );

  const getFilterValue = useCallback(
    (columnId: RowDataKey) => filters.find((f) => f.columnId === columnId)?.value ?? '',
    [filters],
  );

  return (
    <div className="dt-wrapper">
      {/* Header */}
      <div
        className="dt-header"
        role="row"
        style={{ gridTemplateColumns: gridTemplate }}
      >
        {columns.map((col) => {
          const rule = sortRules.find((r) => r.columnId === col.key);
          return (
            <div
              key={col.key}
              className={`dt-header-cell dt-cell--${col.align ?? 'left'}`}
              role="columnheader"
              aria-sort={rule ? (rule.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
              onClick={() => handleHeaderClick(col.key)}
              title={`Click to sort by ${col.label}`}
              id={`header-${col.key}`}
            >
              <span className="dt-header-label">{col.label}</span>
              {rule && (
                <span className="sort-badge" aria-label={`Sort priority ${rule.priority}`}>
                  {rule.direction === 'asc' ? '↑' : '↓'}
                  <sup className="sort-priority">{rule.priority}</sup>
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Filter row */}
      <div
        className="dt-filter-row"
        role="row"
        style={{ gridTemplateColumns: gridTemplate }}
      >
        {columns.map((col) => (
          <div key={col.key} className="dt-filter-cell" role="gridcell">
            <input
              id={`filter-${col.key}`}
              className="dt-filter-input"
              type="text"
              placeholder={`Filter…`}
              value={getFilterValue(col.key)}
              onChange={(e) => handleFilterChange(col.key, e.target.value)}
              aria-label={`Filter by ${col.label}`}
            />
          </div>
        ))}
      </div>

      {/* Virtualized body */}
      <div ref={parentRef} className="dt-scroll-container" role="grid">
        <div
          style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}
        >
          {virtualItems.map((virtualItem) => {
            const row = processedRows[virtualItem.index];
            return (
              <DataRow
                key={row.id}
                row={row}
                columns={columns}
                index={virtualItem.index}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  transform: `translateY(${virtualItem.start}px)`,
                  height: `${ROW_HEIGHT}px`,
                  display: 'grid',
                  gridTemplateColumns: gridTemplate,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Footer row count */}
      <div className="dt-footer">
        <span>
          {processedRows.length.toLocaleString()} of {rows.length.toLocaleString()} rows
        </span>
      </div>
    </div>
  );
}

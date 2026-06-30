import type { RowData, RowDataKey, RowUpdateEvent } from '../features/analytics/types/analytics.types';
import { getTenantRows } from './tenants';

// ── Types ──────────────────────────────────────────────────────────────────────

type EventHandler = (event: RowUpdateEvent) => void;
type DisconnectHandler = () => void;

export interface MockSocket {
  /** Attach a message listener */
  onMessage(handler: EventHandler): void;
  /** Attach a disconnect (error/drop) listener */
  onDisconnect(handler: DisconnectHandler): void;
  /** Manually kill the connection (for testing reconnect path) */
  kill(): void;
  /** Close normally */
  close(): void;
}

// ── Mutable field keys that can be updated via the stream ─────────────────────

const MUTABLE_FIELDS: RowDataKey[] = ['status', 'revenue', 'lastActive'];

type StatusValue = RowData['status'];
const STATUSES: StatusValue[] = ['active', 'inactive', 'pending'];

function randomStatus(): StatusValue {
  return STATUSES[Math.floor(Math.random() * STATUSES.length)];
}

function randomDateStr(): string {
  const start = new Date('2024-01-01').getTime();
  const end = Date.now();
  return new Date(start + Math.random() * (end - start)).toISOString().split('T')[0];
}

function randomRevenue(): number {
  return Math.round(Math.random() * 9_900_000 + 100_000);
}

function buildPartialUpdate(row: RowData): Partial<RowData> & { id: string } {
  // Pick 1-2 random mutable fields to update
  const keys = [...MUTABLE_FIELDS].sort(() => Math.random() - 0.5).slice(0, Math.ceil(Math.random() * 2));
  const patch: Partial<RowData> & { id: string } = { id: row.id };

  for (const key of keys) {
    switch (key) {
      case 'status':
        patch.status = randomStatus();
        break;
      case 'revenue':
        patch.revenue = randomRevenue();
        break;
      case 'lastActive':
        patch.lastActive = randomDateStr();
        break;
    }
  }

  return patch;
}

// ── MockSocket factory ────────────────────────────────────────────────────────

/**
 * Creates a mock WebSocket-like emitter that:
 *  - Fires a row-level update every 800ms for the given tenant
 *  - Supports manual kill() to simulate a dropped connection
 *  - Is safe to close() normally without firing disconnect handlers
 */
export function createMockSocket(tenantId: string): MockSocket {
  const messageHandlers: EventHandler[] = [];
  const disconnectHandlers: DisconnectHandler[] = [];

  let intervalId: ReturnType<typeof setInterval> | null = null;
  let alive = true;

  function startInterval(): void {
    const rows = getTenantRows(tenantId);

    intervalId = setInterval(() => {
      if (!alive) return;

      // Pick a random row to update
      const row = rows[Math.floor(Math.random() * rows.length)];
      const patch = buildPartialUpdate(row);

      const event: RowUpdateEvent = { tenantId, row: patch };
      for (const h of messageHandlers) h(event);
    }, 800);
  }

  startInterval();

  return {
    onMessage(handler: EventHandler): void {
      messageHandlers.push(handler);
    },

    onDisconnect(handler: DisconnectHandler): void {
      disconnectHandlers.push(handler);
    },

    kill(): void {
      if (!alive) return;
      alive = false;
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
      // Notify disconnect handlers (simulated drop)
      for (const h of disconnectHandlers) h();
    },

    close(): void {
      // Normal close — does NOT fire disconnect handlers
      alive = false;
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    },
  };
}

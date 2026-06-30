import type { Tenant, RowData, RowStatus } from '../features/analytics/types/analytics.types';

// ── Tenant registry ────────────────────────────────────────────────────────────

export const TENANTS: Tenant[] = [
  { id: 'tenant-alpha', name: 'Alpha Corp' },
  { id: 'tenant-beta', name: 'Beta Industries' },
  { id: 'tenant-gamma', name: 'Gamma Solutions' },
];

// ── Deterministic seedable pseudo-random ──────────────────────────────────────

function seededRandom(seed: number): () => number {
  let s = seed;
  return function () {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

// ── Static data pools ─────────────────────────────────────────────────────────

const REGIONS = ['us-east', 'us-west', 'eu-central', 'ap-southeast', 'ap-northeast', 'sa-east'];
const STATUSES: RowStatus[] = ['active', 'inactive', 'pending'];
const FIRST_NAMES = ['Alice', 'Bob', 'Carol', 'Dave', 'Eve', 'Frank', 'Grace', 'Hank', 'Iris', 'Jack'];
const LAST_NAMES = ['Smith', 'Jones', 'Williams', 'Brown', 'Taylor', 'Moore', 'Jackson', 'White', 'Harris', 'Martin'];
const COMPANIES = ['Acme', 'Globex', 'Initech', 'Umbrella', 'Stark', 'Wayne', 'Cyberdyne', 'Weyland', 'Tyrell', 'Oscorp'];

function pickFrom<T>(arr: T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

// ── Row generator ─────────────────────────────────────────────────────────────

function generateRows(tenantId: string, count: number): RowData[] {
  const rand = seededRandom(tenantId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0));
  const rows: RowData[] = [];

  const baseDate = new Date('2024-01-01').getTime();
  const oneYear = 365 * 24 * 60 * 60 * 1000;

  for (let i = 0; i < count; i++) {
    const firstName = pickFrom(FIRST_NAMES, rand);
    const lastName = pickFrom(LAST_NAMES, rand);
    const company = pickFrom(COMPANIES, rand);

    rows.push({
      id: `${tenantId}-row-${String(i).padStart(5, '0')}`,
      name: `${company} ${String(i + 1).padStart(4, '0')}`,
      status: pickFrom(STATUSES, rand),
      region: pickFrom(REGIONS, rand),
      revenue: Math.round(rand() * 9_900_000 + 100_000), // $100k – $10M
      lastActive: new Date(baseDate + rand() * oneYear).toISOString().split('T')[0],
      owner: `${firstName} ${lastName}`,
    });
  }

  return rows;
}

// ── Row cache (generated once per tenant) ────────────────────────────────────

const rowCache = new Map<string, RowData[]>();

export function getTenantRows(tenantId: string): RowData[] {
  if (!rowCache.has(tenantId)) {
    rowCache.set(tenantId, generateRows(tenantId, 10_000));
  }
  return rowCache.get(tenantId)!;
}

// ── Async fetch with delay + real abort ──────────────────────────────────────

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

/** Fetch rows for a tenant. Throws DOMException('AbortError') on abort. */
export async function fetchTenantRows(tenantId: string, signal: AbortSignal): Promise<RowData[]> {
  const delayMs = 200 + Math.random() * 300; // 200-500ms
  await sleep(delayMs, signal);
  return getTenantRows(tenantId);
}

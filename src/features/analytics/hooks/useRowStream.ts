import { useEffect, useRef, useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createMockSocket } from '../../../mocks/ws-server';
import type { MockSocket } from '../../../mocks/ws-server';
import type { RowData, StreamState } from '../types/analytics.types';

// ── Exponential backoff ───────────────────────────────────────────────────────

const MAX_RETRIES = 5;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 30_000;

function backoffDelay(attempt: number): number {
  return Math.min(BASE_DELAY_MS * Math.pow(2, attempt), MAX_DELAY_MS);
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export interface UseRowStreamReturn extends StreamState {
  killConnection: () => void;
}

export function useRowStream(tenantId: string): UseRowStreamReturn {
  const queryClient = useQueryClient();
  const [streamState, setStreamState] = useState<StreamState>({
    status: 'connected',
    attempt: 0,
  });

  // Refs so callbacks in closures always see the latest values
  const socketRef = useRef<MockSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attemptRef = useRef(0);
  const unmountedRef = useRef(false);
  // Whether the kill was user-initiated (skip reconnect) vs an unintended drop
  const userKilledRef = useRef(false);

  const connect = useCallback(() => {
    if (unmountedRef.current) return;

    const socket = createMockSocket(tenantId);
    socketRef.current = socket;

    socket.onMessage((event) => {
      if (unmountedRef.current) return;

      // Patch only the single affected row immutably
      queryClient.setQueryData<RowData[]>(['tenant-rows', tenantId], (old) => {
        if (!old) return old;
        const idx = old.findIndex((r) => r.id === event.row.id);
        if (idx === -1) return old;
        const updated = [...old];
        updated[idx] = { ...updated[idx], ...event.row };
        return updated;
      });
    });

    socket.onDisconnect(() => {
      if (unmountedRef.current || userKilledRef.current) return;

      const nextAttempt = attemptRef.current + 1;
      attemptRef.current = nextAttempt;

      if (nextAttempt > MAX_RETRIES) {
        setStreamState({ status: 'stale', attempt: nextAttempt });
        return;
      }

      setStreamState({ status: 'reconnecting', attempt: nextAttempt });

      const delay = backoffDelay(nextAttempt - 1);
      console.warn(`[WS] Disconnected — reconnect attempt ${nextAttempt}/${MAX_RETRIES} in ${delay}ms`);

      reconnectTimerRef.current = setTimeout(() => {
        if (!unmountedRef.current) connect();
      }, delay);
    });

    setStreamState({ status: 'connected', attempt: 0 });
    attemptRef.current = 0;
  }, [tenantId, queryClient]);

  // Only useEffect for WebSocket lifecycle
  useEffect(() => {
    unmountedRef.current = false;
    userKilledRef.current = false;
    connect();

    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current !== null) clearTimeout(reconnectTimerRef.current);
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [connect]);

  const killConnection = useCallback(() => {
    userKilledRef.current = true;
    if (reconnectTimerRef.current !== null) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    socketRef.current?.kill();
    socketRef.current = null;
    console.warn('[WS] Connection manually killed by user');
    setStreamState({ status: 'stale', attempt: 0 });
  }, []);

  return { ...streamState, killConnection };
}

import type { ConnectionStatus } from '../types/analytics.types';

interface StaleBannerProps {
  status: ConnectionStatus;
  attempt: number;
  maxRetries?: number;
}

const MAX_RETRIES = 5;

export function StaleBanner({ status, attempt, maxRetries = MAX_RETRIES }: StaleBannerProps) {
  if (status !== 'reconnecting' && status !== 'stale') return null;

  const isReconnecting = status === 'reconnecting';

  return (
    <div
      className={`stale-banner ${isReconnecting ? 'stale-banner--reconnecting' : 'stale-banner--stale'}`}
      role="alert"
      aria-live="polite"
    >
      <span className="stale-banner__icon">{isReconnecting ? '⟳' : '⚠'}</span>
      <span className="stale-banner__message">
        {isReconnecting
          ? `Reconnecting… attempt ${attempt}/${maxRetries}`
          : 'Live updates unavailable — data may be outdated'}
      </span>
      {isReconnecting && (
        <span className="stale-banner__pulse" aria-hidden="true" />
      )}
    </div>
  );
}

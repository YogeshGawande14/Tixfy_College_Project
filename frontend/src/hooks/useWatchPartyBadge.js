import { useCallback, useEffect, useState } from 'react';
import { WatchPartyAPI } from '../api';

export function useWatchPartyBadge(enabled) {
  const [pendingCount, setPendingCount] = useState(0);

  const refresh = useCallback(() => {
    if (!enabled || document.hidden) return;
    WatchPartyAPI.pendingInvites()
      .then((invites) => {
        setPendingCount(Array.isArray(invites) ? invites.length : 0);
      })
      .catch(() => {});
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setPendingCount(0);
      return;
    }

    refresh();
    const timer = setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [enabled, refresh]);

  return { pendingCount, refresh };
}

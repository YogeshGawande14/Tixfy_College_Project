import { useEffect, useState } from 'react';
import { ShowAPI } from '../api';

export function useCityShows(cityId, retry = 0) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!cityId) return;
    let cancelled = false;
    ShowAPI.getUpcomingByCity(cityId)
      .then((shows) => {
        if (!cancelled) {
          setResult({
            cityId,
            retry,
            ids: new Set((Array.isArray(shows) ? shows : []).map((show) => show.movie?.id).filter((id) => id != null)),
            error: false,
          });
        }
      })
      .catch(() => {
        if (!cancelled) setResult({ cityId, retry, ids: null, error: true });
      });
    return () => { cancelled = true; };
  }, [cityId, retry]);

  if (!cityId) return { ids: null, loading: false, error: false };
  if (result?.cityId !== cityId || result.retry !== retry) {
    return { ids: null, loading: true, error: false };
  }
  return { ids: result.ids, loading: false, error: result.error };
}

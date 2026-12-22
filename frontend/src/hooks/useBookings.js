import { useCallback, useEffect, useState } from 'react';
import { BookingAPI } from '../api';
import { TixifyRecommendations } from '../utils/recommendations';

export function useBookings(enabled = true) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');

  const loadBookings = useCallback(async () => {
    if (!enabled) {
      setBookings([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await BookingAPI.getByUser();
      const list = Array.isArray(data) ? data : [];
      setBookings(list);
      TixifyRecommendations.syncBookings(list);
    } catch (err) {
      setError(err.message || 'Failed to load bookings');
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const cancelBooking = useCallback(async (id) => {
    const updated = await BookingAPI.cancel(id);
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...updated } : b)));
    return updated;
  }, []);

  return { bookings, loading, error, reload: loadBookings, cancelBooking };
}

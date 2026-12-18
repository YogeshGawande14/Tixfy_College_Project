import { useCallback, useEffect, useState } from 'react';
import { MovieAPI } from '../api';

export function useMovies() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMovies = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await MovieAPI.getAll();
      setMovies(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load movies');
      setMovies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMovies();
  }, [loadMovies]);

  return { movies, loading, error, reload: loadMovies };
}

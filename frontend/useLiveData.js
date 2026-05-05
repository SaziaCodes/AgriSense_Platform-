// src/hooks/useLiveData.js
import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchLatest } from '../services/api';

export function useLiveData(token, intervalMs = 2000) {
  const [data,    setData]    = useState(null);
  const [error,   setError]   = useState(null);
  const [loading, setLoading] = useState(true);
  const timerRef = useRef(null);

  const poll = useCallback(async () => {
    if (!token) return;
    try {
      const reading = await fetchLatest(token);
      setData(reading);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    poll();                                          // immediate first fetch
    timerRef.current = setInterval(poll, intervalMs);
    return () => clearInterval(timerRef.current);
  }, [token, intervalMs, poll]);

  return { data, error, loading };
}

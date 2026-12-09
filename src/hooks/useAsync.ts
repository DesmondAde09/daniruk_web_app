import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api';

export function useAsync<T>(loader: () => Promise<T>, requestKey?: string | number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const sequence = useRef(0);
  const previousKey = useRef(requestKey);
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  }, [loader]);

  const reload = useCallback(async () => {
    const request = ++sequence.current;
    if (previousKey.current !== requestKey) {
      previousKey.current = requestKey;
      setData(null);
    }
    setLoading(true);
    setError(null);
    setErrorStatus(null);
    try {
      const result = await loaderRef.current();
      if (request === sequence.current) setData(result);
      return result;
    } catch (caught) {
      if (request === sequence.current) {
        setError(caught instanceof Error ? caught.message : 'Something went wrong.');
        setErrorStatus(caught instanceof ApiError ? caught.status : null);
      }
      return null;
    } finally {
      if (request === sequence.current) setLoading(false);
    }
  }, [requestKey]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void reload(), 0);
    return () => {
      window.clearTimeout(timeout);
      sequence.current += 1;
    };
  }, [reload]);

  return { data, setData, error, errorStatus, loading, reload };
}

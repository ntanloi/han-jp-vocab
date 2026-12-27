import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { fetchHealth } from '../lib/api';

const SLOW_WAKE_THRESHOLD_MS = 2500;

export function useHealthCheck() {
  const query = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => fetchHealth(signal),
    retry: 1,
    retryDelay: 2000,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const [isWakingSlowly, setIsWakingSlowly] = useState(false);

  useEffect(() => {
    if (!query.isPending && !query.isFetching) {
      setIsWakingSlowly(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setIsWakingSlowly(true);
    }, SLOW_WAKE_THRESHOLD_MS);
    return () => window.clearTimeout(timer);
  }, [query.isPending, query.isFetching]);

  return {
    ...query,
    isWakingSlowly,
  };
}

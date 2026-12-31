import { useEffect, useState } from 'react';

/** Return the latest value after it has remained unchanged for the delay. */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(() => value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(() => value), Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

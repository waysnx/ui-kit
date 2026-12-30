import { useContext, useEffect, useRef, useState } from 'react';
import { MapsContext } from '../providers/MapsProvider';
import type { Address, CalculateRoute, RouteInfo, TransportMode } from '../types';

function valid(route: RouteInfo) {
  return typeof route?.distance === 'string' && route.distance.trim() &&
    typeof route.duration === 'string' && route.duration.trim() &&
    Number.isFinite(route.distanceMeters) && route.distanceMeters >= 0 &&
    Number.isFinite(route.durationSeconds) && route.durationSeconds >= 0;
}

export function useRoute(addresses: Address[], mode: TransportMode, calculateRoute?: CalculateRoute,
  onCalculate?: (route: RouteInfo) => void) {
  const config = useContext(MapsContext)?.config;
  const provider = calculateRoute ?? config?.calculateRoute;
  const key = JSON.stringify([addresses, mode]);
  const generation = useRef(0);
  const [result, setResult] = useState<RouteInfo>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setResult(undefined);
    setPending(false);
    setError('');
    return () => { generation.current++; };
  }, [key, provider]);

  const disabled = pending || !provider || addresses.length < 2 ||
    addresses.some(address => !address.formatted?.trim());

  async function calculate() {
    if (!provider || disabled) return;
    const id = ++generation.current;
    setPending(true);
    setError('');
    setResult(undefined);
    let route: RouteInfo;
    try {
      route = await provider(addresses, mode);
      if (!valid(route)) throw new Error('Invalid route');
    } catch {
      if (generation.current === id) setError('Unable to calculate this route. Please try again.');
      return;
    } finally {
      if (generation.current === id) setPending(false);
    }
    if (generation.current !== id) return;
    setResult(route);
    onCalculate?.(route);
  }

  const message = !provider ? 'Route provider unavailable' : pending ? 'Calculating route…' : error;
  return { result, disabled, calculate, message };
}

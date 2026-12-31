import { useState, useCallback, useEffect, useRef } from 'react';
import type { GeoCoordinates } from '../types';
import { requestLocation } from '../utils/locationRequest';

export interface UseCurrentLocationReturn {
  location: GeoCoordinates | null;
  loading: boolean;
  error: string | null;
  getLocation: () => void;
}

export function useCurrentLocation(): UseCurrentLocationReturn {
  const [location, setLocation] = useState<GeoCoordinates | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);
  useEffect(() => () => { request.current++; }, []);

  const getLocation = useCallback(() => {
    const id = ++request.current;
    setLoading(true);
    setError(null);
    requestLocation(
      position => {
        if (id !== request.current) return;
        setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLoading(false);
      },
      err => {
        if (id !== request.current) return;
        setError(err.message);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
    );
  }, []);

  return { location, loading, error, getLocation };
}

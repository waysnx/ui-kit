import { useState, useEffect, useRef } from 'react';
import type { CurrentLocationButtonProps } from '../../types';
import { requestLocation } from '../../utils/locationRequest';

export function CurrentLocationButton({ onLocation, onError, loading: externalLoading = false, className = '' }: CurrentLocationButtonProps) {
  const [loading, setLoading] = useState(false);
  const request = useRef(0);
  useEffect(() => () => { request.current++; }, []);

  const handleClick = () => {
    if (loading || externalLoading) return;
    const id = ++request.current;
    setLoading(true);
    requestLocation(
      pos => {
        if (id !== request.current) return;
        setLoading(false);
        onLocation?.({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      err => {
        if (id !== request.current) return;
        setLoading(false);
        onError?.(err);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <button className={`wx-adv-address-selector__current-location ${className}`} onClick={handleClick}
      disabled={loading || externalLoading} type="button" aria-label="Use current location" aria-busy={loading || externalLoading}>
      {loading || externalLoading ? 'Getting location...' : 'Use my current location'}
    </button>
  );
}

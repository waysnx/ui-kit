import { useContext, useEffect, useRef, useState } from 'react';
import { MapsContext } from '../../providers/MapsProvider';
import type { GeoCoordinates, MapViewProps, MapsAdapter } from '../../types';

// Serialize use of a shared adapter across unmounts and StrictMode effect replays.
const leases = new WeakMap<MapsAdapter, Promise<void>>();
const defaultCenter = { lat: 40.7128, lng: -74.006 };

export function MapView({ center, zoom, markers = [], mapType = 'roadmap', onMapClick, onMarkerClick,
  onError, showControls = true, height = 400, className = '' }: MapViewProps) {
  const context = useContext(MapsContext);
  const adapter = context?.adapter;
  const createAdapter = context?.config.createAdapter;
  const location = center ?? context?.defaultCenter ?? defaultCenter;
  const level = zoom ?? context?.defaultZoom ?? 12;
  const container = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onMapClick, onMarkerClick, onError, location, level, mapType });
  callbacks.current = { onMapClick, onMarkerClick, onError, location, level, mapType };
  const [ready, setReady] = useState<MapsAdapter | null>(null);
  const [error, setError] = useState('');
  const [activeType, setActiveType] = useState(mapType);
  const markerIds = useRef(new Map<string, (typeof markers)[number]>());

  useEffect(() => { setActiveType(mapType); }, [mapType]);
  useEffect(() => {
    setReady(null);
    setError('');
    const node = container.current;
    let instance: MapsAdapter | null;
    try { instance = createAdapter?.() ?? adapter ?? null; }
    catch (reason) {
      const err = reason instanceof Error ? reason : new Error('Map adapter creation failed.');
      setError(err.message); callbacks.current.onError?.(err); return;
    }
    if (!node || !instance) return;
    const map = instance;
    const previous = leases.get(map) ?? Promise.resolve();
    let release!: () => void;
    const lease = new Promise<void>(resolve => { release = resolve; });
    leases.set(map, previous.then(() => lease));
    let cancelled = false;
    let initialized = false;
    const dispose = () => {
      try { map.destroy(); } finally { release(); }
    };
    void (async () => {
      await previous;
      if (cancelled) { release(); return; }
      try {
        const current = callbacks.current;
        await map.initialize(node, { center: current.location, zoom: current.level, mapType: current.mapType });
        initialized = true;
        if (cancelled) { dispose(); return; }
        setReady(map);
      } catch (reason) {
        try { dispose(); } catch { /* Release even if the adapter failed to initialize. */ }
        if (!cancelled) {
          const err = reason instanceof Error ? reason : new Error('Map initialization failed.');
          setError(err.message); callbacks.current.onError?.(err);
        }
      }
    })();
    return () => {
      cancelled = true;
      if (initialized) { try { dispose(); } catch { /* Adapter cleanup must not break unmount. */ } }
    };
  }, [adapter, createAdapter]);

  useEffect(() => {
    if (!ready) return;
    ready.setCenter(location);
    ready.setZoom(level);
    ready.setMapType?.(activeType);
  }, [ready, location.lat, location.lng, level, activeType]);

  useEffect(() => {
    if (!ready) return;
    const ids = new Map<string, (typeof markers)[number]>();
    markerIds.current = ids;
    markers.forEach(marker => ids.set(ready.addMarker(marker), marker));
    return () => {
      ids.forEach((_, id) => { try { ready.removeMarker(id); } catch { /* Map may already be destroyed. */ } });
      ids.clear();
    };
  }, [ready, markers]);

  useEffect(() => {
    if (!ready) return;
    const offMap = ready.onMapClick?.((coords: GeoCoordinates) => callbacks.current.onMapClick?.(coords));
    const offMarker = ready.onMarkerClick?.(id => {
      const marker = markerIds.current.get(id);
      if (marker) callbacks.current.onMarkerClick?.(marker);
    });
    return () => { offMap?.(); offMarker?.(); };
  }, [ready]);

  return <div className={`wx-adv-map ${className}`} style={{ height }}>
    <div ref={container} className="wx-adv-map__container" style={{ width: '100%', height: '100%' }} />
    {(!adapter && !createAdapter || error) && <div role="status" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
      {error || 'Configure a maps adapter to display the map.'}
    </div>}
    {showControls && ready?.setMapType && <div className="wx-adv-map__controls">
      {(['roadmap', 'satellite', 'terrain'] as const).map(type => <button key={type} type="button"
        className={`wx-adv-map__control-btn ${activeType === type ? 'wx-adv-map__control-btn--active' : ''}`}
        aria-pressed={activeType === type} onClick={() => setActiveType(type)}>{type}</button>)}
    </div>}
  </div>;
}

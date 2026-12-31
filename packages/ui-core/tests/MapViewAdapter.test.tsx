import React, { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MapView } from '../../ui-maps/src/components/MapView/MapView';
import { MapsProvider } from '../../ui-maps/src/providers/MapsProvider';
import type { MapsAdapter } from '../../ui-maps/src/types';

afterEach(cleanup);

function makeAdapter() {
  let mapClick: ((point: { lat: number; lng: number }) => void) | undefined;
  let markerClick: ((id: string) => void) | undefined;
  const offMap = vi.fn(), offMarker = vi.fn();
  const adapter = {
    initialize: vi.fn().mockResolvedValue(undefined), setCenter: vi.fn(), setZoom: vi.fn(),
    setMapType: vi.fn(), addMarker: vi.fn(() => 'native-marker'), removeMarker: vi.fn(), fitBounds: vi.fn(), destroy: vi.fn(),
    onMapClick: vi.fn(handler => { mapClick = handler; return offMap; }),
    onMarkerClick: vi.fn(handler => { markerClick = handler; return offMarker; }),
  } satisfies MapsAdapter;
  return { adapter, offMap, offMarker, mapClick: () => mapClick, markerClick: () => markerClick };
}

it('initializes, updates markers and forwards map and marker clicks', async () => {
  const { adapter, offMap, offMarker, mapClick, markerClick } = makeAdapter();
  const marker = { id: 'm', position: { lat: 1, lng: 2 } };
  const markers = [marker];
  const onMapClick = vi.fn(), onMarkerClick = vi.fn();
  const view = render(<StrictMode><MapsProvider config={{ adapter }}><MapView center={{ lat: 3, lng: 4 }}
    markers={markers} onMapClick={onMapClick} onMarkerClick={onMarkerClick} /></MapsProvider></StrictMode>);
  await waitFor(() => expect(adapter.addMarker).toHaveBeenCalledWith(marker));
  expect(adapter.initialize).toHaveBeenCalledWith(expect.any(HTMLElement), { center: { lat: 3, lng: 4 }, zoom: 12, mapType: 'roadmap' });
  act(() => { mapClick()?.({ lat: 5, lng: 6 }); markerClick()?.('native-marker'); });
  expect(onMapClick).toHaveBeenCalledWith({ lat: 5, lng: 6 });
  expect(onMarkerClick).toHaveBeenCalledWith(marker);
  fireEvent.click(view.getByRole('button', { name: 'satellite' }));
  expect(adapter.setMapType).toHaveBeenCalledWith('satellite');
  view.unmount();
  expect(adapter.removeMarker).toHaveBeenCalledWith('native-marker');
  expect(adapter.destroy).toHaveBeenCalledOnce();
  expect(offMap).toHaveBeenCalledOnce();
  expect(offMarker).toHaveBeenCalledOnce();
});

it('reports failed initialization and displays an unavailable state without a provider', async () => {
  const { adapter } = makeAdapter();
  adapter.initialize.mockRejectedValueOnce(new Error('offline'));
  const onError = vi.fn();
  const view = render(<MapsProvider config={{ adapter }}><MapView onError={onError} /></MapsProvider>);
  await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.any(Error)));
  expect(view.getByRole('status').textContent).toBe('offline');
  expect(adapter.destroy).toHaveBeenCalledOnce();
  view.unmount();
  expect(render(<MapView />).getByRole('status').textContent).toContain('Configure');
});

it('destroys an adapter that initializes after unmount', async () => {
  const { adapter } = makeAdapter();
  let finish!: () => void;
  adapter.initialize.mockReturnValue(new Promise<void>(resolve => { finish = resolve; }));
  const view = render(<MapsProvider config={{ adapter }}><MapView /></MapsProvider>);
  await waitFor(() => expect(adapter.initialize).toHaveBeenCalledOnce());
  view.unmount();
  await act(async () => finish());
  expect(adapter.destroy).toHaveBeenCalledOnce();
});

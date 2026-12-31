# @waysnx/ui-maps

> 🤖 **AI agents & LLMs:** See **LLM.md** (shipped with this package) for a structured integration guide — map components and geolocation utilities.

Maps and location components from WaysNX — address search, map views, route planning, and geolocation.

## Installation

```bash
npm install @waysnx/ui-maps
```

Requires `react` and `react-dom` (>=18) as peer dependencies.

If your bundler does not import package CSS automatically, include the stylesheet:

```ts
import "@waysnx/ui-maps/dist/index.css";
```

## Overview

`@waysnx/ui-maps` provides maps and location UI — map views and markers, address search and selection, geolocation, distance calculation, route planning, and geofence editing. A `MapsProvider` and a location hook support shared maps configuration and state.

## Adapter / backend requirement (important)

`@waysnx/ui-maps` is **adapter-based by design**. The package ships the UI, layout, and interaction shells but deliberately contains **no bundled maps vendor SDK or backend**. The following components require an external maps/geocoding adapter or backend to become functional:

- **`MapView`** - initializes a maps adapter and forwards map options, markers and supported click events.
- **`AddressAutocomplete`** — requires a geocoding/places backend to return address suggestions.
- **`AddressSelector`** — requires a geocoding backend for address lookup/selection.
- **`DistanceCalculator`** — requires a routing/distance backend to compute real distances.

Wire your provider of choice (e.g. Google Maps, Mapbox, or your own service) through `MapsProvider`. Until an adapter is connected, these components render an informational placeholder rather than functional map/geocoding output. This is intentional: **no maps vendor dependency is bundled**, so consumers choose and pay for their own provider.

## Representative exports

- Map display: `MapView`, `MapMarker`, `GeofenceEditor`
- Location & address: `AddressSelector`, `AddressAutocomplete`, `LocationPicker`, `CurrentLocationButton`, `DistanceCalculator`, `RoutePlanner`
- Provider & hooks: `MapsProvider`, `useMapsContext`, `useCurrentLocation`

See the documentation site for the complete, authoritative export and prop reference.

## Usage

```tsx
import { MapsProvider, MapView } from "@waysnx/ui-maps";

export function Example() {
  // makeMapAdapter is supplied by your application.
  return (
    <MapsProvider config={{ createAdapter: makeMapAdapter }}>
      <MapView />
    </MapsProvider>
  );
}
```

## Documentation

Full component and API reference: https://uikit.waysnx.tech

## MapView adapter lifecycle

Use `createAdapter` to create a separate `MapsAdapter` for each map. An existing `config.adapter` is also supported for a single map at a time. The adapter initializes the supplied container, adds and removes markers, and is destroyed on unmount. Implement optional `setMapType`, `onMapClick` and `onMarkerClick` methods to enable map type controls and click callbacks. Marker click handlers receive the ID returned by `addMarker`. Click subscription methods return an unsubscribe function. Handle initialization failures with `onError`.

The application supplies its map SDK, credentials and adapter. No map tiles are loaded without one.

## Routing provider

Pass `calculateRoute(addresses, mode)` to either component or through `MapsProvider` config. A component callback overrides the provider. Return a promise for the complete route with display strings `distance` and `duration`, plus numeric `distanceMeters` and `durationSeconds`. Reject when routing fails.

Supply stops in travel order. At least two nonblank formatted addresses are required. `DistanceCalculator` passes the result to `onCalculate(route)`. `RoutePlanner` passes the total as `onCalculate([route])`. Neither component generates example routes. The action is disabled without a provider. Input changes discard pending results.

CurrentLocationButton and useCurrentLocation request browser geolocation on demand. Location access requires browser permission and generally a secure context. Handle errors for unsupported or denied requests.

# @waysnx/ui-maps — AI Agent Guide

> **Part of the WaysNX UI Kit.** Full integration guide: see `@waysnx/ui-kit` LLM.md (shipped with that package).

---

## ⭐ What this package does

Provider-agnostic maps and location UI shells. Provides address search, map views, route planning, geolocation, and geofence editing. You supply the maps provider (Google Maps, Mapbox, Leaflet, etc.) via `MapsProvider`.

---

## Package info

- **npm:** `@waysnx/ui-maps` v1.0.1 (companion package — NOT in `@waysnx/ui-kit` meta)
- **Install:** `npm install @waysnx/ui-maps`
- **Peer deps:** `react >=18`, `react-dom >=18`
- **CSS (required):** `import '@waysnx/ui-maps/dist/index.css'`

---

## Architecture

UI shells for maps functionality — **provider-agnostic**. You supply the maps provider (Google Maps, Mapbox, Leaflet, etc.) via `MapsProvider`.

```tsx
import { MapsProvider } from '@waysnx/ui-maps';

<MapsProvider config={{ provider: 'google', apiKey: '...' }}>
  <App />
</MapsProvider>
```

---

## Exported components

| Component | Purpose |
|-----------|---------|
| `AddressSelector` | Address selection with search |
| `AddressAutocomplete` | Type-ahead address input |
| `CurrentLocationButton` | Get user's current location |
| `LocationPicker` | Interactive map location selection |
| `DistanceCalculator` | Calculate distance between points |
| `RoutePlanner` | Route planning with waypoints |
| `MapView` | Map display container |
| `MapMarker` | Map marker/pin |
| `GeofenceEditor` | Draw/edit geofence boundaries |

## Provider & hooks

- `MapsProvider` / `useMapsContext` — maps context
- `useCurrentLocation` — geolocation hook

## Routing provider

Pass `calculateRoute(addresses, mode)` to either component or through `MapsProvider` config. A component callback overrides the provider. Return a promise for the complete route with display strings `distance` and `duration`, plus numeric `distanceMeters` and `durationSeconds`. Reject when routing fails.

Supply stops in travel order. At least two nonblank formatted addresses are required. `DistanceCalculator` passes the result to `onCalculate(route)`. `RoutePlanner` passes the total as `onCalculate([route])`. Neither component generates example routes. The action is disabled without a provider. Input changes discard pending results.

## MapView adapter

Configure `MapsProvider` with `createAdapter` for independent map instances or `adapter` for a single map. Implement optional map-type and click subscription methods to enable those features. `onError` reports initialization failures. The application supplies the SDK and credentials.

CurrentLocationButton respects its loading prop and reports unsupported or denied geolocation through onError. useCurrentLocation exposes errors through its error string.

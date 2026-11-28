# SafePath Routing Engine Deep Analysis (`06_Routing_Engine_Deep_Analysis.md`)

## 1. Overview & Architecture
The SafePath routing engine operates across a client-server boundary:
- **Frontend**: `frontend/src/routing/RouteController.js`, `frontend/src/services/RoutingService.js`, and `frontend/src/routing/RouteRenderer.js`
- **Backend**: `backend/src/services/routingService.js` and `backend/src/services/safetyService.js`

When a user triggers route calculation, `RouteController.findRoutes(source, destination, onRouteSelected)` calls `RoutingService.getRoutes(source, destination)`, which sends a `POST` request to `/api/v1/routes` with `{ source, destination }` (where both are `[lat, lng]` arrays).

---

## 2. OSRM Integration & Routing Profile

### 2.1 Exact OSRM URL & Configuration
From `backend/src/config/config.js` (line 8):
```js
osrmBaseUrl: process.env.OSRM_BASE_URL || 'https://router.projectosrm.org'
```
*(Note: The default hostname is `router.projectosrm.org` — missing the hyphen in `router.project-osrm.org`, which causes DNS/connection failures unless overridden via `OSRM_BASE_URL`, triggering the offline fallback!)*

From `backend/src/services/routingService.js` (lines 35–37):
```js
const sourceLngLat = `${sLng},${sLat}`;
const destLngLat = `${dLng},${dLat}`;
const url = `${config.osrmBaseUrl}/route/v1/foot/${sourceLngLat};${destLngLat}?geometries=geojson&overview=full&alternatives=true`;
```

### 2.2 Profile & Query Parameters
- **OSRM Profile**: `foot` (`/route/v1/foot/...`)
- **Query Parameters**:
  - `geometries=geojson`: Requests GeoJSON `LineString` coordinate arrays instead of encoded polylines.
  - `overview=full`: Requests full-resolution route geometry (not simplified).
  - `alternatives=true`: Requests alternative routes from OSRM.
- **Missing Parameters**:
  - `steps=true` (turn-by-turn navigation instructions are not requested)
  - `annotations=true` (no per-segment speed/duration/node metadata)
  - `continue_straight` / `bearings` / `radiuses` (no snapping radius limits or heading constraints)
- **Timeout**: `AbortSignal.timeout(6000)` (6 seconds, `routingService.js` line 43).
- **Caching**: `cacheService` caches OSRM results for `300000` ms (`5 minutes`, line 6) using key `route:${sLat.toFixed(5)},${sLng.toFixed(5)}:${dLat.toFixed(5)},${dLng.toFixed(5)}` (line 28). Fallback routes are cached for `30000` ms (`30 seconds`, line 85).

---

## 3. Coordinate Format & Geometry Transformation

### 3.1 Input Validation & OSRM Request Order
- `calculateRoutes(sourceCoords, destCoords)` expects `[lat, lng]` arrays (`routingService.js` lines 15–26).
- It validates that both are 2-element arrays, parses floats, and checks bounds (`-90 <= lat <= 90`, `-180 <= lng <= 180`).
- For OSRM, coordinates are **correctly** flipped to `lng,lat` (`${sLng},${sLat};${dLng},${dLat}`, lines 35–37).

### 3.2 OSRM Response Parsing & Leaflet Format
- OSRM returns GeoJSON coordinates in `[lng, lat]` order.
- `routingService.js` flips them back to `[lat, lng]` for Leaflet:
  - Line 54: `const primaryCoords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);`
  - Line 58: `const coordinates = route.geometry.coordinates.map(c => [c[1], c[0]]);`
- **No encoded polyline** is used; GeoJSON `[lng, lat]` arrays are converted directly to `[lat, lng]` arrays.
- **Frontend Rendering** (`frontend/src/routing/RouteRenderer.js` lines 15–20):
  - `L.polyline(route.coordinates, { color, weight, opacity, lineJoin: 'round' }).addTo(MapState.routeLayer);`
  - Selected route: `weight: 6`, `opacity: 0.9`, `color: route.color`, and `polyline.bringToFront()`.
  - Unselected routes: `weight: 4`, `opacity: 0.45`, `color: "#64748b"`.

---

## 4. The "Three Routes Mystery"

How are the 3 route cards ("Safest Route", "Fastest Route", "Alternative Route") generated? There are **two completely different code paths**:

### Path A: When OSRM Succeeds (`routingService.js` lines 48–80)
1. **OSRM Alternatives**: OSRM public servers typically return **1 or 2** routes (occasionally 3, though `alternatives=true` often yields only 1 or 2 depending on road network).
2. **If OSRM returns 1 route** (`processedRoutes.length === 1`, lines 72–75):
   - It calls `createSimulatedAlternative(processedRoutes[0], safetyData)` (lines 90–121).
   - **Important**: Even with `createSimulatedAlternative`, `processedRoutes` only has **2 routes** (the OSRM route + 1 simulated alternative), NOT 3!
   - How `createSimulatedAlternative` works (lines 90–121):
     - Keeps index `0` and `coords.length - 1` fixed.
     - Applies a sine-wave geometric offset to every intermediate vertex:
       ```js
       const offsetLat = 0.0022;
       const offsetLng = 0.0022;
       const factor = Math.sin((i / coords.length) * Math.PI);
       return [c[0] + offsetLat * factor, c[1] - offsetLng * factor];
       ```
     - Multiplies `distance` and `duration` by `1.15`.
     - Evaluates `evaluateRouteSafety(altCoords, safetyData)` and artificially penalizes the result: `safetyScore: Math.max(15, safetyEvaluation.score - 10)` and subtracts 5–20 from `lighting`, `police`, `crowd`, `transit`, while adding 10 to `traffic`.
3. **Labelling & Ordering (`orderRoutes`, lines 123–170)**:
   - Picks the route with the highest `safetyScore` -> `"Safest Route"` (`color: "var(--color-safe)"`).
   - Among remaining routes, picks the one with lowest `duration` -> `"Fastest Route"` (`color: "var(--color-primary)"`).
   - Any remaining routes -> `"Alternative Route"` (`color: "var(--text-muted)"`).

### Path B: When OSRM Fails — Offline Fallback (`getFallbackRoutes`, lines 180–296)
When OSRM fails (e.g. due to timeout, network error, or the `router.projectosrm.org` typo), `catch (error)` invokes `getFallbackRoutes(sourceCoords, destCoords)`, which **always returns exactly 3 routes**:
1. **Fastest Route** (`route-1`, lines 189–206):
   - `fastestCoords = [source, dest]` — a **2-point straight line** between origin and destination!
   - `fastestDist = getRouteLength(fastestCoords)` (Haversine distance in meters).
   - `fastestDur = Math.max(60, Math.round(fastestDist / 1.3))` (assumes 1.3 m/s walking speed).
   - Breakdown & score are computed purely from `coordHash` bitshifts (NOT `evaluateRouteSafety`).
2. **Safest Route** (`route-0`, lines 208–233):
   - **4-point piecewise-linear detour** (NOT Bézier curves):
     - `safestMid1 = [source[0] + latDiff * 0.35 + 0.0010, source[1] + lngDiff * 0.25 - 0.0008]`
     - `safestMid2 = [source[0] + latDiff * 0.70 + 0.0008, source[1] + lngDiff * 0.75 - 0.0010]`
     - `safestCoords = [source, safestMid1, safestMid2, dest]`
   - Breakdown & score are computed purely from `coordHash` bitshifts.
3. **Alternative Route** (`route-2`, lines 235–260):
   - **4-point piecewise-linear detour** in the opposite direction:
     - `altMid1 = [source[0] + latDiff * 0.40 - 0.0012, source[1] + lngDiff * 0.30 + 0.0012]`
     - `altMid2 = [source[0] + latDiff * 0.65 - 0.0012, source[1] + lngDiff * 0.70 + 0.0012]`
     - `alternateCoords = [source, altMid1, altMid2, dest]`
   - Breakdown & score are computed purely from `coordHash` bitshifts.

> **Note**: In `routingService.js`, there is no `calculateStraightLineRoute` function — the fallback function is named `getFallbackRoutes(source, dest)` (line 180) and uses `getRouteLength(coords)` (line 172).

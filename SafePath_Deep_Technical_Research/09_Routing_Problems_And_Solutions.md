# SafePath Routing Problems & Solutions (`09_Routing_Problems_And_Solutions.md`)

## 1. Root Causes of the "Routes Crossing Houses / Beaches / Inappropriate Areas" Problem

Code inspection of `backend/src/services/routingService.js` and `backend/src/config/config.js` reveals **three distinct root causes** that make routes cut directly through buildings, houses, water bodies, and beaches:

### Root Cause 1: Broken Default OSRM Hostname (`router.projectosrm.org`) -> Constant Fallback Activation
- In `backend/src/config/config.js` (line 8):
  ```js
  osrmBaseUrl: process.env.OSRM_BASE_URL || 'https://router.projectosrm.org'
  ```
- The official OSRM demo server domain is **`router.project-osrm.org`** (with a hyphen). `router.projectosrm.org` (without a hyphen) is not the official OSRM server.
- Unless `OSRM_BASE_URL` is explicitly overridden in `.env`, every `fetch(url)` call in `routingService.js` fails and falls back to `getFallbackRoutes(sourceCoords, destCoords)` (line 83).
- **`getFallbackRoutes` does zero road-network routing**:
  - **Fastest Route**: 2-point straight line `[source, dest]` across whatever buildings, rivers, or beaches lie between them.
  - **Safest Route**: 4-point polyline `[source, safestMid1, safestMid2, dest]` with hardcoded `±0.0010` / `±0.0008` degree (~90–110m) offsets.
  - **Alternative Route**: 4-point polyline `[source, altMid1, altMid2, dest]` with hardcoded `±0.0012` degree (~130m) offsets.
  - All three fallback routes cut blindly through houses, private property, and terrain.

### Root Cause 2: `createSimulatedAlternative` Geometrically Warps Road Coordinates Off-Road
- Even when OSRM *does* succeed (e.g., if `OSRM_BASE_URL` is configured properly), if OSRM returns only 1 route (`processedRoutes.length === 1`, `routingService.js` line 72), the backend calls `createSimulatedAlternative(processedRoutes[0], safetyData)` (lines 90–121).
- `createSimulatedAlternative` shifts every intermediate vertex of the valid OSRM road polyline by a mathematical sine curve:
  ```js
  const offsetLat = 0.0022; // ~244 meters north
  const offsetLng = 0.0022; // ~235 meters west
  const factor = Math.sin((i / coords.length) * Math.PI);
  return [c[0] + offsetLat * factor, c[1] - offsetLng * factor];
  ```
- Shifting a valid street-following polyline by up to ~244m north-west guarantees that the "Alternative Route" leaves the road network and slices directly through residential blocks, houses, parks, and beaches.

### Root Cause 3: OSRM Profile, Snapping, and Parameter Limitations (When OSRM Is Reachable)
- **Foot Profile & Demo Server**: `routingService.js` line 37 uses `/route/v1/foot/...`. Note that `router.project-osrm.org` primarily serves the `car` profile reliably; `foot` on the public demo endpoint may either route via car-like or incomplete pedestrian graphs, or snap origin/destination to the nearest OSM way without radius limits.
- **No Snapping Radius (`radiuses`) or Geometry Validation**:
  - There is no `radiuses` parameter sent to OSRM to reject points placed far from walkable roads (e.g., inside a beach or private compound).
  - There is no post-response geometry validation (e.g., checking segment lengths or building/water intersections).
- **Missing `steps=true`**: No turn-by-turn street names or maneuver waypoints are requested or verified.

---

## 2. Secondary Routing & Scoring Bugs Observed

1. **Only 2 Routes Returned When OSRM Returns 1 Route**:
   - `if (processedRoutes.length === 1)` adds only 1 simulated alternative, resulting in 2 routes instead of 3.
2. **Fallback Routes Ignore `safetyData`**:
   - `getFallbackRoutes` calls `getSafetyDataForRoute([source, dest])` on line 181, then **never uses `safetyData`**, instead generating fake scores from `coordHash` bitshifts.
3. **2-Point Fallback Sampling**:
   - Even if `evaluateRouteSafety` were called on the 2-point `[source, dest]` fallback, `sampleRate = 1` only checks the start and end points, ignoring the entire path in between.

---

## 3. Recommended Solutions

1. **Fix the Default OSRM URL**:
   - Change `config.js` line 8 to `'https://router.project-osrm.org'` (or use a dedicated pedestrian routing engine like OpenRouteService `foot-walking`, Valhalla `pedestrian`, or GraphHopper `foot` with real OSM pedestrian data).
2. **Eliminate `createSimulatedAlternative` Sine-Wave Offsetting**:
   - Never apply raw coordinate offsets (`+0.0022 * sin(...)`) to a road polyline.
   - Instead, generate genuine alternative road routes by:
     - Requesting `alternatives=3` from OSRM (or routing engine), or
     - Computing a detour waypoint perpendicular to the midpoint and snapping/routing *through* the routing engine (`source -> detourWaypoint -> dest`), so every segment stays on real walkable roads.
3. **Fix or Clearly Label Offline Fallback**:
   - Do not present straight-line / 4-point offset fallbacks as valid walking routes without a clear UI warning (`isFallback: true`).
4. **Add OSRM Snapping & Waypoint Validation**:
   - Add `steps=true` and `radiuses=...` to OSRM requests, and inspect `waypoints[i].distance` in the OSRM response to warn if origin/destination snapped far from a road (e.g., > 100m).
5. **Compute Safety-Aware Routing**:
   - Instead of only scoring routes *after* OSRM returns shortest/fastest paths, pass `avoid_polygons` (for `risk` zones) to a routing engine that supports avoidance (e.g. OpenRouteService or Valhalla) or route via high-safety intermediate waypoints (`police`/`lighting` corridors).

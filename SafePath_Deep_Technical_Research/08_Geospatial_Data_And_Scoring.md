# SafePath Geospatial Data & Safety Scoring (`08_Geospatial_Data_And_Scoring.md`)

## 1. Geospatial Libraries & Distance Calculations

### 1.1 Turf.js Usage
- **Turf.js is NOT used anywhere** in `backend/src/services/safetyService.js`, `backend/src/services/routingService.js`, or any of the inspected frontend map/routing files (`RouteController.js`, `RouteRenderer.js`, `MapManager.js`, `MarkerManager.js`, `LayerManager.js`, `RoutingService.js`).

### 1.2 Haversine Formula (`safetyService.js` lines 4–16)
Distance between two `[lat, lng]` coordinates `c1` and `c2` is computed in meters using a custom Haversine implementation:
```js
export function getDistance(c1, c2) {
  const R = 6371000; // Earth radius in meters
  const lat1 = c1[0] * Math.PI / 180;
  const lat2 = c2[0] * Math.PI / 180;
  const dLat = (c2[0] - c1[0]) * Math.PI / 180;
  const dLon = (c2[1] - c1[1]) * Math.PI / 180;

  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1) * Math.cos(lat2) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
```
Additionally, `getDegreeDistanceSq(c1, c2)` (lines 19–21) computes squared Euclidean distance in degrees:
```js
function getDegreeDistanceSq(c1, c2) {
  return Math.pow(c1[0] - c2[0], 2) + Math.pow(c1[1] - c2[1], 2);
}
```

---

## 2. Safety Data Selection (`getSafetyDataForRoute`)

`getSafetyDataForRoute(routeCoords)` (`safetyService.js` lines 216–320):
1. If `!routeCoords || routeCoords.length < 2`, defaults to `AP_CITIES_DATA.vijayawada`.
2. Calls `getClosestAPCity(start[0], start[1])` using only `routeCoords[0]` (the start coordinate):
   - Computes `getDegreeDistanceSq([lat, lng], cityData.center)` against 7 Andhra Pradesh cities: `vijayawada`, `visakhapatnam`, `kakinada`, `tirupati`, `guntur`, `nellore`, `kurnool`.
   - If `minDistanceSq < 0.08` (roughly ~30 km radius), returns that city's hardcoded `AP_CITIES_DATA` object (`police`, `lighting`, `transit`, `crowd`, `risk`).
3. **Dynamic Fallback Generation** (lines 229–319):
   - If outside all 7 AP cities (`minDistanceSq >= 0.08`), synthesizes mock safety features anchored relative to `start`, `mid`, and `end`:
     - `police`: 2 stations offset from `start` and `end`.
     - `lighting`: ~6 lamp posts evenly spaced along `routeCoords` with slight `[+0.00008, -0.00008]` offset.
     - `transit`: 2 bus stops near `start` and `end`.
     - `crowd`: 3 zones near `start`, `end`, and `mid` (the `mid` zone is always `"Low"` density with `value: 28`, `radius: 95`).
     - `risk`: 1 `"High"` risk zone near `mid` (`[mid[0] + 0.0004, mid[1] - 0.0004]`, `radius: 65`).

---

## 3. Route Sampling & Safety Scoring (`evaluateRouteSafety`)

From `safetyService.js` lines 323–421:

### 3.1 Sample Point Selection
- `const sampleRate = Math.max(1, Math.floor(coordinates.length / 15));` (line 332)
- Loops `for (let i = 0; i < coordinates.length; i += sampleRate)` — targeting up to ~15–16 sample points along the route polyline.
- Note: On a 2-point fallback route (`[source, dest]`), `sampleRate` is `1` and `samplesCount` is `2` (only endpoints are sampled, never the midpoint!).

### 3.2 Point-to-Feature Distance & Scoring Rules
For each sampled coordinate `coord`, Haversine `getDistance(coord, feature.coords)` is computed against every feature:
1. **Police Proximity** (lines 340–346):
   - `< 200m` -> `+1.0`
   - `< 450m` -> `+0.5`
2. **Lighting Proximity** (lines 349–355):
   - `< 120m` -> `+1.0`
   - `< 250m` -> `+0.4`
3. **Transit Proximity** (lines 358–364):
   - `< 200m` -> `+1.0`
   - `< 400m` -> `+0.4`
4. **Crowd Density** (lines 367–385):
   - Defaults `activeCrowdValue = 50`. If `dist < zone.radius`, `activeCrowdValue = zone.value` (last matching zone wins).
   - `< 35` -> `15` | `>= 75` -> `95` | `>= 50` -> `85` | otherwise -> `50`.
5. **High Risk Penalty** (lines 388–393):
   - For every `risk` zone where `dist < zone.radius`, `highRiskPenalty += 30`.

### 3.3 Deterministic Coordinate Hash Perturbation & Final Score
- Computes `coordHash = Math.round((Math.abs(startLat + endLat) + Math.abs(startLng + endLng)) * 100000)` (lines 396–398).
- Applies hash-based perturbation to each sub-score (lines 401–405):
  - `lightingScore`: `clamp(10, 100, round((lightingPoints / samplesCount) * 100) + (coordHash % 16) - 8)`
  - `policeScore`: `clamp(5, 100, round((policePoints / samplesCount) * 100) + ((coordHash >> 1) % 11) - 5)`
  - `transitScore`: `clamp(10, 100, round((transitPoints / samplesCount) * 100) + ((coordHash >> 2) % 13) - 6)`
  - `crowdScore`: `clamp(10, 100, round(crowdScoreSum / samplesCount) + ((coordHash >> 3) % 15) - 7)`
  - `trafficScore`: `clamp(10, 95, round(90 - (crowdScore * 0.15)) + ((coordHash >> 4) % 9) - 4)`
- **Weighted Formula** (lines 407–409):
  ```js
  baseScore = (lightingScore * 0.35) + (crowdScore * 0.25) + (policeScore * 0.20) + (transitScore * 0.10) + (trafficScore * 0.10);
  finalScore = clamp(10, 99, Math.round(baseScore - highRiskPenalty));
  ```

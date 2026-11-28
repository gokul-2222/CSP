# 03 — Backend Complete Technical Analysis

> **Scope:** Exhaustive line-by-line analysis of `C:\Users\rites\Desktop\SF\backend\`. Every endpoint, controller, service, middleware, configuration, and algorithm documented below is derived strictly from the inspected source files.  
> **Note on `backend/verify.ps1`:** Attempted to read `C:\Users\rites\Desktop\SF\backend\verify.ps1`, which does not exist on disk (`file does not exist`).

---

## 1. Backend File Inventory & Dependencies

| File Path | Role | Exports / Entry Point |
| :--- | :--- | :--- |
| `backend/package.json` | ESM package manifest (`"type": "module"`) | Scripts: `start`, `dev` (`node src/server.js`); Deps: `cors ^2.8.5`, `dotenv ^16.4.5`, `express ^4.19.2`, `morgan ^1.10.0` |
| `backend/.env.example` | Environment variable template | `PORT`, `NODE_ENV`, `CLIENT_URL`, `CORS_ORIGIN`, `OSRM_BASE_URL`, `NOMINATIM_BASE_URL` |
| `backend/src/server.js` | Express app bootstrap, middleware, static serving, SPA fallback, HTTP listener | Starts `app.listen(config.port)` |
| `backend/src/config/config.js` | Loads `dotenv` and exports runtime config | `config` |
| `backend/src/routes/api.js` | Express Router mounted at `/api/v1` | `default` (`router`) |
| `backend/src/controllers/geocodeController.js` | HTTP handlers for `/geocode/search` & `/geocode/reverse` | `search`, `reverse` |
| `backend/src/controllers/routingController.js` | HTTP handler for `/routes` | `getRoutes` |
| `backend/src/controllers/safetyController.js` | HTTP handler for `/safety/zones` | `getSafetyZones` |
| `backend/src/controllers/sharingController.js` | HTTP handlers for `/journeys/share` & `/journeys/:id` | `share`, `getJourney` |
| `backend/src/services/geocodeService.js` | Nominatim geocoding proxy with caching & timeout handling | `searchAddress`, `reverseGeocode` |
| `backend/src/services/routingService.js` | OSRM routing proxy, route ranking, simulated alternative, offline fallback | `calculateRoutes`, `getSafetyDataForRoute` (re-exported) |
| `backend/src/services/safetyService.js` | AP cities safety database, dynamic fixture generator, route safety evaluator | `getDistance`, `getSafetyDataForRoute`, `evaluateRouteSafety` |
| `backend/src/services/sharingService.js` | In-memory `Map` store for shared trips | `registerSharedJourney`, `getSharedJourney` |
| `backend/src/services/cacheService.js` | In-memory TTL `Map` cache (max 1000 keys) | `cacheService` (singleton instance of `CacheService`) |
| `backend/src/middleware/validator.js` | Express middleware for query & body parameter presence validation | `validateQueryParams`, `validateBodyParams` |
| `backend/src/middleware/errorHandler.js` | Global Express 4-arg error middleware | `errorHandler` |
| `backend/src/utils/logger.js` | Timestamped console logger | `logger` (`info`, `error`, `warn`) |

---

## 2. Server Bootstrap, Configuration & Middleware

### 2.1 `backend/src/config/config.js`
Calls `dotenv.config()` immediately on import and exports:
```js
export const config = {
  port: process.env.PORT || 5000,
  env: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  osrmBaseUrl: process.env.OSRM_BASE_URL || 'https://router.projectosrm.org',
  nominatimBaseUrl: process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org'
};
```
Note: `CORS_ORIGIN` from `.env.example` is read directly via `process.env.CORS_ORIGIN || '*'` in `server.js`, not through `config.js`. `config.clientUrl` is defined in `config.js` but not referenced in `server.js`.

### 2.2 `backend/src/server.js`
1. **CORS:** `cors({ origin: process.env.CORS_ORIGIN || '*', methods: ['GET', 'POST', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization'] })`
2. **Body Parsing:** `express.json({ limit: '512kb' })` and `express.urlencoded({ extended: true })`
3. **HTTP Request Logging:** `morgan('dev')`
4. **Static Client Serving:**
   - Checks `fs.existsSync(distPath)` where `distPath = ../../frontend/dist` and `devPath = ../../frontend`.
   - Serves `staticPath` (`distPath` if it exists, else `devPath`).
   - Also mounts `/css` -> `../../css` and `/js` -> `../../js` for a root-level `index.html`.
5. **API Mount:** `app.use('/api/v1', apiRouter)`
6. **Utility & SPA Routes:**
   - `GET /health` -> `res.redirect('/api/v1/health')`
   - `GET /spectator` -> sends `${staticPath}/index.html` (returns `404 { status: 'error', message: 'index.html not found' }` on error).
   - `GET *` -> skips paths starting with `/api/` (`if (req.path.startsWith('/api/')) return next()`), otherwise sends `${staticPath}/index.html`.
7. **Error Handler:** `app.use(errorHandler)`
8. **Startup:** `app.listen(config.port)` logs port, env, `staticPath`, `config.osrmBaseUrl`, and `config.nominatimBaseUrl`.

### 2.3 `backend/src/middleware/validator.js`
- **`validateQueryParams(requiredParams)`:** Checks `req.query[param] === undefined || req.query[param] === ''` (preserving valid falsy values like `0`). On failure returns HTTP `400`:
  ```json
  { "status": "error", "message": "Missing required query parameters: <comma-separated>" }
  ```
- **`validateBodyParams(requiredParams)`:** Checks `req.body[param] === undefined || req.body[param] === null`. On failure returns HTTP `400`:
  ```json
  { "status": "error", "message": "Missing required body parameters: <comma-separated>" }
  ```

### 2.4 `backend/src/middleware/errorHandler.js`
- Signature: `errorHandler(err, req, res, next)`
- Logs `Error processing request to ${req.method} ${req.url}: ${err.message}` and `err.stack || ''` via `logger.error`.
- `statusCode = err.statusCode || 500`
- `responseMessage`: if `statusCode === 500 && process.env.NODE_ENV === 'production'`, returns `'An unexpected error occurred. Please try again.'`; otherwise `err.message || 'Internal Server Error'`.
- Response JSON: `{ status: 'error', statusCode, message: responseMessage }`.

### 2.5 `backend/src/utils/logger.js`
Exports `logger` with `info`, `error`, and `warn`, formatting messages as `[LEVEL] <ISO-8601 timestamp> - <msg>` to `console.log`, `console.error`, and `console.warn`.

### 2.6 `backend/src/services/cacheService.js`
In-memory `Map`-based TTL cache (`cacheService` singleton):
- **`get(key)`:** Returns `null` if missing. If `Date.now() > entry.expiry`, deletes entry, logs expiration, and returns `null`. Otherwise returns `entry.value`.
- **`set(key, value, ttlMs = 300000)`:** Evicts the oldest inserted key (`this.cache.keys().next().value`) when `this.cache.size >= 1000`, then stores `{ value, expiry: Date.now() + ttlMs }`.
- **`delete(key)`** and **`clear()`**: Direct `Map` operations.

---

## 3. Internal API Endpoints Reference

All API routes are prefixed with `/api/v1` (mounted in `server.js`).

### 3.1 `GET /api/v1/health` (and `GET /health` -> 302 redirect)
- **Purpose:** Service health check and uptime telemetry.
- **Handler:** Inline in `backend/src/routes/api.js` (lines 11–21).
- **Middleware:** None.
- **Request:** No params or body.
- **Response (`200 OK`):**
  ```json
  {
    "status": "success",
    "data": {
      "status": "healthy",
      "timestamp": "2026-11-28T09:15:53.000Z",
      "uptimeSeconds": 123,
      "environment": "development"
    }
  }
  ```
- **External Dependencies:** None.

---

### 3.2 `GET /api/v1/geocode/search`
- **Purpose:** Forward-geocode a text address/place query into matching coordinates.
- **Middleware:** `validateQueryParams(['q'])`
- **Controller:** `geocodeController.search` (`backend/src/controllers/geocodeController.js`)
- **Service:** `geocodeService.searchAddress(q.trim())` (`backend/src/services/geocodeService.js`)
- **External API:** OpenStreetMap Nominatim `/search` (`${config.nominatimBaseUrl}/search`)
- **Request Query Params:**
  - `q` (string, required, non-empty after `.trim()`)
- **Response (`200 OK`):**
  ```json
  {
    "status": "success",
    "data": [
      {
        "lat": "16.5061743",
        "lon": "80.6480153",
        "display_name": "Vijayawada, NTR District, Andhra Pradesh, India",
        "type": "city",
        "importance": 0.65,
        "place_id": 123456
      }
    ]
  }
  ```
  *(Returns `data: []` if Nominatim returns a non-array response.)*
- **Error Cases:**
  - `400`: Missing `q`, non-string `q`, or whitespace-only `q` (`{ status: 'error', message: 'Missing or invalid query parameter "q"' }`).
  - `429`: Nominatim rate limit (`{ status: 'error', message: 'Geocoding service is temporarily rate-limited. Please wait a moment.' }`).
  - `502` / `503`: Nominatim non-OK HTTP response (`503` if upstream `>= 500`, `502` otherwise) or unexpected network error (`503`).
  - `504`: Request aborted/timed out after `10000ms` (`{ status: 'error', message: 'Geocoding search timed out. The mapping service may be slow — please try again.' }`).

---

### 3.3 `GET /api/v1/geocode/reverse`
- **Purpose:** Reverse-geocode latitude/longitude coordinates into a human-readable address.
- **Middleware:** `validateQueryParams(['lat', 'lon'])`
- **Controller:** `geocodeController.reverse` (`backend/src/controllers/geocodeController.js`)
- **Service:** `geocodeService.reverseGeocode(latNum, lonNum)` (`backend/src/services/geocodeService.js`)
- **External API:** OpenStreetMap Nominatim `/reverse` (`${config.nominatimBaseUrl}/reverse`)
- **Request Query Params:**
  - `lat` (number/numeric string, required, `-90 <= lat <= 90`)
  - `lon` (number/numeric string, required, `-180 <= lon <= 180`)
- **Response (`200 OK`):**
  ```json
  {
    "status": "success",
    "data": {
      "display_name": "MG Road, Vijayawada, ...",
      "lat": "16.5075",
      "lon": "80.6550",
      "address": { "...": "..." }
    }
  }
  ```
  *Graceful Fallback Responses (`200 OK` with empty `address: {}`):*
  - On Nominatim `404` or missing `display_name`: `{ display_name: "${lat.toFixed(4)}, ${lon.toFixed(4)}", address: {} }`
  - On `10000ms` timeout or unexpected network error: `{ display_name: "${lat.toFixed(5)}, ${lon.toFixed(5)}", address: {} }`
- **Error Cases:**
  - `400`: Missing `lat`/`lon`, `NaN` after `parseFloat`, or out-of-bounds (`lat < -90 || lat > 90 || lon < -180 || lon > 180`).
  - `429`: Nominatim rate limit (`429`).
  - `502` / `503`: Nominatim non-404 non-OK HTTP status.

---

### 3.4 `POST /api/v1/routes`
- **Purpose:** Calculate, rank, and safety-score pedestrian routes between source and destination coordinates.
- **Middleware:** `validateBodyParams(['source', 'destination'])`
- **Controller:** `routingController.getRoutes` (`backend/src/controllers/routingController.js`)
- **Service:** `routingService.calculateRoutes(source, destination)` -> `safetyService.getSafetyDataForRoute` & `safetyService.evaluateRouteSafety`
- **External API:** OSRM `/route/v1/foot/...` (`${config.osrmBaseUrl}/route/v1/foot/...`)
- **Request Body:**
  ```json
  {
    "source": [16.5062, 80.6480],
    "destination": [16.5185, 80.6210]
  }
  ```
  Both `source` and `destination` must be 2-element arrays `[lat, lng]` of valid numbers within `[-90, 90]` and `[-180, 180]`.
- **Response (`200 OK`):**
  Array of 2 or 3 route objects ordered as `[Safest Route, Fastest Route, ...Alternative Route]`:
  ```json
  {
    "status": "success",
    "data": [
      {
        "id": "route-0",
        "name": "Safest Route",
        "distance": 3240.5,
        "duration": 2333.1,
        "coordinates": [[16.5062, 80.6480], "..."],
        "safetyScore": 79,
        "color": "var(--color-safe)",
        "breakdown": {
          "lighting": 82,
          "police": 75,
          "crowd": 88,
          "transit": 70,
          "traffic": 77
        }
      }
    ]
  }
  ```
- **Error Cases:**
  - `400`: Missing `source`/`destination`, not 2-element arrays, `NaN` values, or out-of-bounds coordinates (`[-90, 90]` / `[-180, 180]`).
  - *Note:* Upstream OSRM failures/timeouts do **not** return 5xx; `routingService` catches all errors and returns offline simulated routes from `getFallbackRoutes(source, destination)`.

---

### 3.5 `POST /api/v1/safety/zones`
- **Purpose:** Retrieve safety infrastructure & hazard fixtures (police, lighting, transit, crowd, risk) for a route's coordinate array.
- **Middleware:** None.
- **Controller:** `safetyController.getSafetyZones` (`backend/src/controllers/safetyController.js`)
- **Service:** `getSafetyDataForRoute(coordinates)` (imported from `routingService.js`, which re-exports it from `safetyService.js`)
- **External API:** None (in-memory `AP_CITIES_DATA` or deterministic dynamic generation).
- **Request Body:**
  ```json
  {
    "coordinates": [[16.5062, 80.6480], [16.5185, 80.6210]]
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "status": "success",
    "data": {
      "center": [16.5062, 80.6480],
      "police": [{ "id": "...", "name": "...", "coords": [lat, lng], "description": "..." }],
      "lighting": [{ "id": "...", "name": "...", "coords": [lat, lng], "description": "..." }],
      "transit": [{ "id": "...", "name": "...", "coords": [lat, lng], "line": "..." }],
      "crowd": [{ "id": "...", "name": "...", "coords": [lat, lng], "radius": 150, "density": "High", "value": 92, "description": "..." }],
      "risk": [{ "id": "...", "name": "...", "coords": [lat, lng], "radius": 65, "riskLevel": "Medium", "description": "..." }]
    }
  }
  ```
  *(Note: `center` is present when returning a city from `AP_CITIES_DATA`, and omitted when returning dynamically generated fixtures.)*
- **Error Cases:**
  - `400`: `coordinates` is not an array (`{ status: 'error', message: 'Invalid coordinates format. Expecting an array of [lat, lng] points' }`).

---

### 3.6 `POST /api/v1/journeys/share`
- **Purpose:** Register a live shared journey in memory and return a spectator URL.
- **Middleware:** `validateBodyParams(['routeId', 'routes'])`
- **Controller:** `sharingController.share` (`backend/src/controllers/sharingController.js`)
- **Service:** `sharingService.registerSharedJourney(routeId, routes)` (`backend/src/services/sharingService.js`)
- **External API:** None (in-memory `Map` named `activeTrips`).
- **Request Body:**
  ```json
  {
    "routeId": "route-0",
    "routes": [ "..." ]
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "status": "success",
    "data": {
      "id": "TRK-A1B2C3",
      "url": "/spectator?tripId=TRK-A1B2C3&routeId=route-0"
    }
  }
  ```
  *(Trip ID format: `'TRK-' + Math.random().toString(36).substring(2, 8).toUpperCase()`)*
- **Error Cases:**
  - `400`: Missing/null `routeId` or `routes` (from `validateBodyParams` or falsy check in controller).

---

### 3.7 `GET /api/v1/journeys/:id`
- **Purpose:** Retrieve a previously registered shared journey by trip ID.
- **Middleware:** None.
- **Controller:** `sharingController.getJourney` (`backend/src/controllers/sharingController.js`)
- **Service:** `sharingService.getSharedJourney(id)` (`backend/src/services/sharingService.js`)
- **External API:** None (in-memory `Map` lookup).
- **Request Params:** Path parameter `id` (e.g., `TRK-A1B2C3`).
- **Response (`200 OK`):**
  ```json
  {
    "status": "success",
    "data": {
      "id": "TRK-A1B2C3",
      "routeId": "route-0",
      "routes": [ "..." ],
      "createdAt": "2026-11-28T09:15:53.000Z"
    }
  }
  ```
- **Error Cases:**
  - `404`: Trip ID not found in `activeTrips` (`{ status: 'error', message: 'Journey with ID <id> not found' }`).

---

### 3.8 `POST /api/v1/support`
- **Purpose:** Accept a customer support ticket submission.
- **Middleware:** `validateBodyParams(['name', 'email', 'subject', 'description'])`
- **Handler:** Inline in `backend/src/routes/api.js` (lines 38–53).
- **External API:** None (logs to `console.log` only; comment notes *"would connect to email/ticketing service in production"*).
- **Request Body:**
  ```json
  {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "subject": "Route issue",
    "description": "Details..."
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "status": "success",
    "data": {
      "ticketId": "SP-M4X9K2L",
      "message": "Your support request has been received. We will respond within 24 hours."
    }
  }
  ```
  *(Ticket ID format: `` `SP-${Date.now().toString(36).toUpperCase()}` ``)*
- **Error Cases:**
  - `400`: Missing required body params, or `email` fails regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` (`{ status: 'error', message: 'Invalid email address.' }`).

---

## 4. Deep Dive: Routing Service (`backend/src/services/routingService.js`)

### 4.1 OSRM API Call & Profile
- **URL:**
  ```js
  const sourceLngLat = `${sLng},${sLat}`;
  const destLngLat = `${dLng},${dLat}`;
  const url = `${config.osrmBaseUrl}/route/v1/foot/${sourceLngLat};${destLngLat}?geometries=geojson&overview=full&alternatives=true`;
  ```
- **Default Base URL:** `https://router.projectosrm.org` (overridable via `OSRM_BASE_URL`).
- **Profile:** `foot` (pedestrian routing).
- **Parameters:**
  - `geometries=geojson` — returns GeoJSON LineString coordinates `[lng, lat]`.
  - `overview=full` — full-resolution geometry rather than simplified.
  - `alternatives=true` — requests alternative routes from OSRM.
- **Timeout:** `AbortSignal.timeout(6000)` (6 seconds).

### 4.2 Parsing OSRM Response
1. Validates `response.ok` and `data?.routes?.length > 0`; otherwise throws an `Error` into the `catch` block (triggering offline fallback).
2. Extracts `primaryCoords` from `data.routes[0].geometry.coordinates.map(c => [c[1], c[0]])` (converting GeoJSON `[lng, lat]` to Leaflet `[lat, lng]`).
3. Calls `getSafetyDataForRoute(primaryCoords)` **once** using the primary route to anchor the safety dataset for all routes in the response.
4. Maps each OSRM route (`route, index`) into:
   - `id`: `` `route-${index}` ``
   - `name`: `` `Route ${index + 1}` `` (later overwritten by `orderRoutes`)
   - `distance`: `route.distance` (meters)
   - `duration`: `route.duration` (seconds)
   - `coordinates`: `route.geometry.coordinates.map(c => [c[1], c[0]])`
   - `safetyScore`: `safetyEvaluation.score`
   - `breakdown`: `safetyEvaluation.breakdown`

### 4.3 Handling 1 vs 2 vs 3 Route Alternatives
- **1 route returned by OSRM (`processedRoutes.length === 1`):** Calls `createSimulatedAlternative(processedRoutes[0], safetyData)` and pushes it to `processedRoutes`, ensuring at least 2 routes are always returned.
- **2 or 3 routes returned by OSRM:** All returned routes are evaluated with `evaluateRouteSafety` and passed directly to `orderRoutes(processedRoutes)`.
- **Ranking (`orderRoutes(routes)`):**
  1. Finds the route with the highest `safetyScore` -> renames it `"Safest Route"`, sets `color = "var(--color-safe)"`.
  2. From the remaining routes, finds the one with the lowest `duration` -> renames it `"Fastest Route"`, sets `color = "var(--color-primary)"`.
  3. Any other remaining routes (e.g., a 3rd route from OSRM) -> renames to `"Alternative Route"`, sets `color = "var(--text-muted)"`.
  4. Returns `[safestRoute, fastestRoute?, ...remainingAlternatives]`.

### 4.4 `createSimulatedAlternative(primaryRoute, safetyData)`
When OSRM only returns 1 route, this function synthesizes a 2nd route:
1. **Geometry Perturbation:** Keeps start (`i === 0`) and end (`i === coords.length - 1`) fixed. For every intermediate point, offsets by a half-sine arch:
   ```js
   const offsetLat = 0.0022;
   const offsetLng = 0.0022;
   const factor = Math.sin((i / coords.length) * Math.PI);
   return [c[0] + offsetLat * factor, c[1] - offsetLng * factor];
   ```
   *(Because this is a pure geometric sine-wave offset rather than road-snapped routing, intermediate points can pass across buildings or non-walkable terrain.)*
2. **Safety & Metric Adjustments:** Evaluates `evaluateRouteSafety(altCoords, safetyData)`, then applies fixed offsets:
   - `id`: `"route-alt-simulated"`, `name`: `"Alternative Route"`
   - `distance`: `Math.round(primaryRoute.distance * 1.15)` (+15%)
   - `duration`: `Math.round(primaryRoute.duration * 1.15)` (+15%)
   - `safetyScore`: `Math.max(15, safetyEvaluation.score - 10)`
   - `breakdown.lighting`: `Math.max(25, safetyEvaluation.breakdown.lighting - 15)`
   - `breakdown.police`: `Math.max(20, safetyEvaluation.breakdown.police - 10)`
   - `breakdown.crowd`: `Math.max(30, safetyEvaluation.breakdown.crowd - 20)`
   - `breakdown.transit`: `Math.max(30, safetyEvaluation.breakdown.transit - 5)`
   - `breakdown.traffic`: `Math.min(90, safetyEvaluation.breakdown.traffic + 10)`

### 4.5 Offline Fallback: `getFallbackRoutes(source, dest)`
Triggered whenever the OSRM `fetch` throws, times out (>6s), returns non-OK HTTP status, or returns 0 routes:
1. Calls `getSafetyDataForRoute([source, dest])` (note: the returned `safetyData` variable is **not** used in `getFallbackRoutes`).
2. Computes `coordHash = Math.round((Math.abs(source[0] + dest[0]) + Math.abs(source[1] + dest[1])) * 100000)`.
3. Generates 3 synthetic routes (walking speed assumed `1.3 m/s` via `dist / 1.3`):
   - **Route 1 (`id: "route-0"`, `"Safest Route"`, `color: "var(--color-safe)"`):** 4-point polyline `[source, safestMid1, safestMid2, dest]` with `+0.0010`/`-0.0008` and `+0.0008`/`-0.0010` offsets; `duration = Math.max(90, Math.round(safestDist / 1.3))`.
   - **Route 2 (`id: "route-1"`, `"Fastest Route"`, `color: "var(--color-primary)"`):** 2-point straight line `[source, dest]`; `duration = Math.max(60, Math.round(fastestDist / 1.3))`.
   - **Route 3 (`id: "route-2"`, `"Alternative Route"`, `color: "var(--text-muted)"`):** 4-point polyline `[source, altMid1, altMid2, dest]` with `-0.0012`/`+0.0012` offsets; `duration = Math.max(120, Math.round(altDist / 1.3))`.
4. **Scoring in Fallback:** Instead of `evaluateRouteSafety`, each route's `breakdown` is derived deterministically from bit-shifted `coordHash` modulo ranges, and its `safetyScore` is computed with the same weights (`0.35 * lighting + 0.25 * crowd + 0.20 * police + 0.10 * transit + 0.10 * traffic`), rounded.

### 4.6 Caching Mechanism
- **Key:** `` `route:${sLat.toFixed(5)},${sLng.toFixed(5)}:${dLat.toFixed(5)},${dLng.toFixed(5)}` `` (5 decimal places ≈ ~1.1m precision).
- **TTL:** `CACHE_TTL_MS = 300000` (5 minutes) for successful OSRM responses; `30000` (30 seconds) for `getFallbackRoutes` responses.
- **Storage:** In-memory `cacheService` (`Map`, max 1000 entries, FIFO eviction).

---

## 5. Deep Dive: Safety Service (`backend/src/services/safetyService.js`)

### 5.1 Complete `AP_CITIES_DATA` Inventory

`AP_CITIES_DATA` contains hardcoded safety datasets for **7 cities in Andhra Pradesh**:

#### 1. Vijayawada (`vijayawada`) — Center: `[16.5062, 80.6480]`
- **Police (4):**
  - `v_p1`: Suryaraopet Police Station `[16.5115, 80.6385]` — *"AP Police Station - 24/7 emergency response"*
  - `v_p2`: Governorpet Police Station `[16.5145, 80.6272]` — *"AP Police Station - Patrol control center"*
  - `v_p3`: Patamata Police Station `[16.5028, 80.6685]` — *"AP Police Station - Active sub-division"*
  - `v_p4`: Benz Circle Police Kiosk `[16.5062, 80.6635]` — *"Traffic and safety surveillance outpost"*
- **Lighting (4):**
  - `v_l1`: MG Road Commercial Corridor `[16.5075, 80.6550]` — *"Main highway corridor with LED municipal lighting"*
  - `v_l2`: Eluru Road Shopping Corridor `[16.5180, 80.6320]` — *"Well lit commercial high street"*
  - `v_l3`: Besant Road Retail Walkway `[16.5135, 80.6305]` — *"Highly lit shopping bazaar street"*
  - `v_l4`: Benz Circle High-Lux Grid `[16.5060, 80.6625]` — *"Fully illuminated major circle junction"*
- **Transit (3):**
  - `v_t1`: Pandit Nehru Bus Station (PNBS) `[16.5098, 80.6185]` — Line: *"APSRTC City and Intercity Services"*
  - `v_t2`: Vijayawada Junction Railway Station `[16.5185, 80.6210]` — Line: *"Main South Central Railway Nexus"*
  - `v_t3`: Benz Circle RTC Bus Stop `[16.5060, 80.6640]` — Line: *"City commuter express bus line"*
- **Crowd (3):**
  - `v_c1`: Benz Circle Junction `[16.5062, 80.6635]`, radius `150`, density `"High"`, value `92`
  - `v_c2`: Besant Road Bazaar `[16.5135, 80.6300]`, radius `130`, density `"High"`, value `88`
  - `v_c3`: PNBS Passenger Terminal `[16.5095, 80.6180]`, radius `160`, density `"High"`, value `90`
- **Risk (2):**
  - `v_r1`: Rajiv Gandhi Park Back Alley (Quiet) `[16.5050, 80.6120]`, radius `65`, riskLevel `"Medium"`
  - `v_r2`: Canal Bank Bypass Patches `[16.5210, 80.6080]`, radius `75`, riskLevel `"High"`

#### 2. Visakhapatnam (`visakhapatnam`) — Center: `[17.6868, 83.2185]`
- **Police (4):**
  - `viz_p1`: I Town Police Station `[17.6920, 83.2985]`
  - `viz_p2`: II Town Police Station (Dwaraka Nagar) `[17.7280, 83.3020]`
  - `viz_p3`: Maharanipeta Police Station `[17.7082, 83.3085]`
  - `viz_p4`: RK Beach Road Police Kiosk `[17.7125, 83.3245]`
- **Lighting (3):**
  - `viz_l1`: RK Beach Road Promenade `[17.7120, 83.3240]`
  - `viz_l2`: VIP Road Commercial Corridor `[17.7230, 83.3140]`
  - `viz_l3`: Dwaraka Nagar Main Corridor `[17.7290, 83.3015]`
- **Transit (3):**
  - `viz_t1`: Dwaraka Nagar RTC Bus Complex `[17.7275, 83.3030]` — *"APSRTC Main Bus Hub"*
  - `viz_t2`: Visakhapatnam Junction Railway Station `[17.7250, 83.2910]` — *"East Coast Railway Hub"*
  - `viz_t3`: Maddilapalem Bus Station `[17.7345, 83.3235]` — *"Major city commute stop"*
- **Crowd (3):**
  - `viz_c1`: RK Beach Promenade `[17.7140, 83.3255]`, radius `180`, density `"High"`, value `90`
  - `viz_c2`: Jagadamba Junction Shopping Hub `[17.7065, 83.3025]`, radius `140`, density `"High"`, value `85`
  - `viz_c3`: Maddilapalem Junction Complex `[17.7340, 83.3230]`, radius `150`, density `"High"`, value `87`
- **Risk (2):**
  - `viz_r1`: Yarada Hill Road (Ghat Section) `[17.6530, 83.2650]`, radius `100`, riskLevel `"High"`
  - `viz_r2`: Old Port Back Alleys `[17.6910, 83.2940]`, radius `80`, riskLevel `"Medium"`

#### 3. Kakinada (`kakinada`) — Center: `[16.9890, 82.2475]`
- **Police (4):**
  - `kk_p1`: Kakinada I Town Police Station `[16.9555, 82.2370]`
  - `kk_p2`: Kakinada II Town Police Station `[16.9740, 82.2355]`
  - `kk_p3`: Kakinada III Town Police Station `[16.9635, 82.2610]`
  - `kk_p4`: Bhanugudi Circle Police Kiosk `[16.9780, 82.2425]`
- **Lighting (3):**
  - `kk_l1`: Bhanugudi Main Road Corridor `[16.9720, 82.2410]`
  - `kk_l2`: Cinema Road Central Strip `[16.9630, 82.2380]`
  - `kk_l3`: NFCL Road Smart Corridor `[16.9940, 82.2490]`
- **Transit (3):**
  - `kk_t1`: Kakinada Town Railway Station (COA) `[16.9735, 82.2435]` — *"SCR Main Train Terminal"*
  - `kk_t2`: Kakinada RTC Bus Complex `[16.9675, 82.2385]` — *"APSRTC Bus Depot and Intercity terminal"*
  - `kk_t3`: Kakinada Port Railway Station `[16.9540, 82.2590]` — *"Port connection trains"*
- **Crowd (3):**
  - `kk_c1`: Bhanugudi Junction Retail Block `[16.9785, 82.2420]`, radius `130`, density `"High"`, value `86`
  - `kk_c2`: Temple Street Bazaar `[16.9700, 82.2405]`, radius `120`, density `"High"`, value `89`
  - `kk_c3`: Jagannaickpur Bridge Intersection `[16.9525, 82.2415]`, radius `110`, density `"Medium-High"`, value `80`
- **Risk (2):**
  - `kk_r1`: Kakinada Beach Bypass (Quiet at night) `[16.9810, 82.2850]`, radius `95`, riskLevel `"Medium"`
  - `kk_r2`: Industrial Port Canal Alley `[16.9450, 82.2620]`, radius `70`, riskLevel `"High"`

#### 4. Tirupati (`tirupati`) — Center: `[13.6288, 79.4192]`
- **Police (3):**
  - `tpt_p1`: Tirupati East Police Station `[13.6240, 79.4210]`
  - `tpt_p2`: Tirupati West Police Station `[13.6280, 79.4080]`
  - `tpt_p3`: Alipiri Police Checkpost `[13.6520, 79.4010]`
- **Lighting (2):**
  - `tpt_l1`: Alipiri Bypass Corridor `[13.6420, 79.4050]`
  - `tpt_l2`: RTC Bus Stand Road `[13.6190, 79.4220]`
- **Transit (2):**
  - `tpt_t1`: Tirupati Main Railway Station `[13.6225, 79.4195]` — *"Major SCR Pilgrim Rail Hub"*
  - `tpt_t2`: Tirupati Central Bus Station (CBS) `[13.6195, 79.4230]` — *"APSRTC busiest bus depot"*
- **Crowd (2):**
  - `tpt_c1`: Alipiri Pilgrim Path Entrance `[13.6515, 79.4020]`, radius `140`, density `"High"`, value `92`
  - `tpt_c2`: Central Railway Station Yard `[13.6220, 79.4190]`, radius `130`, density `"High"`, value `90`
- **Risk (1):**
  - `tpt_r1`: Zoo Park Outer Ring Road (Unlit) `[13.6150, 79.3780]`, radius `110`, riskLevel `"High"`

#### 5. Guntur (`guntur`) — Center: `[16.3067, 80.4365]`
- **Police (2):**
  - `g_p1`: Arundelpet Police Station `[16.3110, 80.4410]`
  - `g_p2`: Lalapet Police Station `[16.2970, 80.4550]`
- **Lighting (2):**
  - `g_l1`: Lakshmipuram Road Corridor `[16.3150, 80.4280]`
  - `g_l2`: Broadipet Main Road `[16.3130, 80.4370]`
- **Transit (2):**
  - `g_t1`: Guntur Junction Railway Station `[16.3045, 80.4440]` — *"SCR City Rail Terminal"*
  - `g_t2`: NTR Bus Complex Guntur `[16.3000, 80.4510]` — *"APSRTC Regional Bus Hub"*
- **Crowd (2):**
  - `g_c1`: Lakshmipuram Commercial Zone `[16.3160, 80.4290]`, radius `120`, density `"High"`, value `85`
  - `g_c2`: Arundelpet Main Junction `[16.3100, 80.4420]`, radius `130`, density `"High"`, value `87`
- **Risk (1):**
  - `g_r1`: Inner Ring Road Isolated Strip `[16.3310, 80.4650]`, radius `100`, riskLevel `"High"`

#### 6. Nellore (`nellore`) — Center: `[14.4426, 79.9865]`
- **Police (2):**
  - `n_p1`: Dargamitta Police Station `[14.4360, 79.9770]`
  - `n_p2`: Nellore II Town Police Station `[14.4490, 79.9880]`
- **Lighting (1):**
  - `n_l1`: Trunk Road Commercial Axis `[14.4440, 79.9830]`
- **Transit (2):**
  - `n_t1`: Nellore Junction Railway Station `[14.4530, 79.9840]` — *"SCR Coastal Mainline stop"*
  - `n_t2`: Nellore RTC Bus Station `[14.4390, 79.9730]` — *"APSRTC Depot and transit platform"*
- **Crowd (1):**
  - `n_c1`: Trunk Road Shopping Area `[14.4450, 79.9840]`, radius `125`, density `"High"`, value `88`
- **Risk (1):**
  - `n_r1`: Pennar River Bridge Walkway `[14.4690, 79.9820]`, radius `90`, riskLevel `"Medium"`

#### 7. Kurnool (`kurnool`) — Center: `[15.8281, 78.0373]`
- **Police (2):**
  - `knl_p1`: Kurnool I Town Police Station `[15.8320, 78.0430]`
  - `knl_p2`: Kurnool III Town Police Station `[15.8190, 78.0310]`
- **Lighting (1):**
  - `knl_l1`: Kurnool Bellary Road Corridor `[15.8210, 78.0260]`
- **Transit (2):**
  - `knl_t1`: Kurnool City Railway Station `[15.8360, 78.0290]` — *"SCR City connection rail"*
  - `knl_t2`: Kurnool RTC Bus Stand `[15.8250, 78.0410]` — *"APSRTC Bus Station Depot"*
- **Crowd (1):**
  - `knl_c1`: Kondareddy Buruju Fort Plaza `[15.8310, 78.0425]`, radius `120`, density `"High"`, value `87`
- **Risk (1):**
  - `knl_r1`: Tungabhadra River Bypass Lane `[15.8450, 78.0490]`, radius `85`, riskLevel `"High"`

---

### 5.2 City Matching & Dynamic Fixture Generation (`getSafetyDataForRoute`)
1. **Guard:** If `!routeCoords || routeCoords.length < 2`, returns `AP_CITIES_DATA.vijayawada`.
2. **City Matching (`getClosestAPCity(start[0], start[1])`):**
   - Uses `routeCoords[0]` (the route start coordinate).
   - Computes squared Euclidean degree distance: `(lat1 - lat2)^2 + (lng1 - lng2)^2` against each city's `center`.
   - If the minimum squared distance `< 0.08` (≈ `0.2828` degrees, roughly ~31 km), returns that city's dataset from `AP_CITIES_DATA`.
3. **Dynamic Fallback Generation (outside the 7 AP city radii):**
   - Uses `start = routeCoords[0]`, `end = routeCoords[len - 1]`, `mid = routeCoords[Math.floor(len / 2)]` to place synthetic fixtures relative to the route:
     - **Police (2):** `ap_dp1` near `start` (`+0.0011, -0.0007`), `ap_dp2` near `end` (`-0.0011, +0.0007`).
     - **Lighting (~6):** Placed every `interval = Math.max(1, Math.floor(len / 6))` points along `routeCoords`, offset by `(+0.00008, -0.00008)`.
     - **Transit (2):** `ap_dt1` near `start` (`+0.0003, +0.0002`), `ap_dt2` near `end` (`-0.0003, -0.0002`).
     - **Crowd (3):** `ap_dc1` near `start` (`radius: 110, value: 80`), `ap_dc2` near `end` (`radius: 120, value: 88`), `ap_dc3` near `mid` (`radius: 95, value: 28`, `"Low"`).
     - **Risk (1):** `ap_dr1` near `mid` (`+0.0004, -0.0004`, `radius: 65, riskLevel: "High"`).

---

### 5.3 Exact Safety Scoring Algorithm (`evaluateRouteSafety`)

#### Step 1: Sampling Rate
```js
const sampleRate = Math.max(1, Math.floor(coordinates.length / 15));
```
Iterates `for (let i = 0; i < coordinates.length; i += sampleRate)` and increments `samplesCount` (targeting ~15–29 samples depending on coordinate count).

#### Step 2: Per-Sample Proximity & Zone Scoring (Haversine Distance in Meters, `R = 6371000`)
For each sampled coordinate `coord`:
1. **Police Proximity (`policePoints`):**
   - Finds `minPoliceDist` to any station in `safetyData.police`.
   - `minPoliceDist < 200` -> `policePoints += 1.0`
   - `else if minPoliceDist < 450` -> `policePoints += 0.5`
   - `>= 450` -> `+0`
2. **Lighting Proximity (`lightingPoints`):**
   - Finds `minLightDist` to any point in `safetyData.lighting`.
   - `minLightDist < 120` -> `lightingPoints += 1.0`
   - `else if minLightDist < 250` -> `lightingPoints += 0.4`
   - `>= 250` -> `+0`
3. **Transit Proximity (`transitPoints`):**
   - Finds `minTransitDist` to any hub in `safetyData.transit`.
   - `minTransitDist < 200` -> `transitPoints += 1.0`
   - `else if minTransitDist < 400` -> `transitPoints += 0.4`
   - `>= 400` -> `+0`
4. **Crowd Density (`crowdScoreSum`):**
   - Starts with `activeCrowdValue = 50`.
   - Checks every `zone` in `safetyData.crowd`; if `getDistance(coord, zone.coords) < zone.radius`, overwrites `activeCrowdValue = zone.value`.
   - Maps `activeCrowdValue` to `coordCrowdScore`:
     - `< 35` -> `15`
     - `>= 75` -> `95`
     - `>= 50` -> `85`
     - `35 <= activeCrowdValue < 50` -> `50`
   - Adds `coordCrowdScore` to `crowdScoreSum`.
5. **High-Risk Penalty (`highRiskPenalty`):**
   - For every `zone` in `safetyData.risk`: if `getDistance(coord, zone.coords) < zone.radius`, adds `30` to `highRiskPenalty` (cumulative across samples and overlapping zones).

#### Step 3: Coordinate Hash Perturbation & Factor Clamping
```js
const latSum = Math.abs(coordinates[0][0] + coordinates[coordinates.length - 1][0]);
const lngSum = Math.abs(coordinates[0][1] + coordinates[coordinates.length - 1][1]);
const coordHash = Math.round((latSum + lngSum) * 100000);
const perturbation = (coordHash % 16) - 8; // range: [-8, +7]
```
Each sub-score is computed and clamped:
- **`lightingScore`:** `clamp(10, 100, Math.round((lightingPoints / samplesCount) * 100) + perturbation)`
- **`policeScore`:** `clamp(5, 100, Math.round((policePoints / samplesCount) * 100) + ((coordHash >> 1) % 11) - 5)` *(perturbation `[-5, +5]`)*
- **`transitScore`:** `clamp(10, 100, Math.round((transitPoints / samplesCount) * 100) + ((coordHash >> 2) % 13) - 6)` *(perturbation `[-6, +6]`)*
- **`crowdScore`:** `clamp(10, 100, Math.round(crowdScoreSum / samplesCount) + ((coordHash >> 3) % 15) - 7)` *(perturbation `[-7, +7]`)*
- **`trafficScore`:** `clamp(10, 95, Math.round(90 - (crowdScore * 0.15)) + ((coordHash >> 4) % 9) - 4)` *(perturbation `[-4, +4]`, inverse function of `crowdScore`)*

#### Step 4: Exact Weighted Formula & Final Clamp
```js
let baseScore = (lightingScore * 0.35)
              + (crowdScore * 0.25)
              + (policeScore * 0.20)
              + (transitScore * 0.10)
              + (trafficScore * 0.10);

let finalScore = Math.round(baseScore - highRiskPenalty);
finalScore = Math.max(10, Math.min(99, finalScore));
```
- **Weights:** Lighting `35%`, Crowd `25%`, Police `20%`, Transit `10%`, Traffic `10%`.
- **Final Clamp Boundaries:** Minimum `10`, Maximum `99`.

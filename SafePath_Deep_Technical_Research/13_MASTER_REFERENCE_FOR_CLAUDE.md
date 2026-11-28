# SafePath (`SF`) — Master Technical Reference for Claude

> **Purpose**: Single authoritative, code-verified technical reference for **SafePath (SafeRoute Navigator)** located at `C:\Users\rites\Desktop\SF`. Synthesized from all 63 project source files and research documents `01`–`12`. Every file path, symbol name, formula, threshold, endpoint, and limitation is directly verified from code.

---

## 1. Executive Overview & True Tech Stack

SafePath is a **personal safety pedestrian route planner and emergency SOS web application** with a decoupled **Vanilla ES6 + Vite** frontend and a **Node.js + Express** REST API backend.

> **Important Ground Truth**: SafePath does **NOT** use React, Vue, Angular, TypeScript, Firebase, MongoDB, PostgreSQL, WebSockets, or WebLLM/AI. All client-side UI is vanilla DOM manipulation with Leaflet, and all backend persistence is in-memory `Map` storage (`cacheService`, `activeTrips`) paired with browser `localStorage`.

| Layer | Actual Technology | Source / Version | Purpose |
|---|---|---|---|
| **Frontend Runtime** | Vanilla ES6 Modules (`type="module"`) | `frontend/index.html`, `frontend/src/main.js` | Modular SPA orchestration, zero framework overhead |
| **Build Tool** | Vite | `^5.2.11` (`frontend/vite.config.js`) | Dev server (`:5173`), `/api/v1` proxy, production bundling (`dist/`) |
| **Mapping** | Leaflet.js (unpkg CDN) | `1.9.4` (`frontend/index.html`) | Interactive map, `divIcon` markers, `L.polyline`, `L.circle`, `L.layerGroup` |
| **Map Tiles** | OpenStreetMap & Google Maps XYZ | `MapManager.js` | Raster base tiles (`maxZoom: 19`) |
| **UI Styling & Icons** | Custom CSS + FontAwesome + Google Fonts | `style.css`, `chat.css`, FA `6.4.0`, `Inter`/`Outfit` | Dark glassmorphic UI, `.sp-*` chat styles |
| **Backend Runtime** | Node.js (18+) + Express | `^4.19.2` (`backend/package.json`) | REST API (`/api/v1/*`), static SPA host, external API proxy |
| **Backend Middleware** | `cors`, `dotenv`, `morgan` | `^2.8.5`, `^16.4.5`, `^1.10.0` | CORS, `.env` loading, HTTP request logging |
| **External APIs** | OSRM (foot), Nominatim (search/reverse) | Public HTTP endpoints | Pedestrian routing & geocoding (proxied by backend) |
| **Browser APIs** | Geolocation, Web Audio, `localStorage`, Clipboard, `tel:` | Native Web APIs | GPS locate, sawtooth siren synthesis, local persistence, link copy |
| **Legacy Prototype** | Root `index.html`, `css/`, `js/` | Served at `/css`, `/js` by `server.js` | Earlier monolithic client-only version (no backend proxy) |

---

## 2. Complete File & Function Inventory + Dependency Map

### 2.1 Entry Points
- **Frontend**: `frontend/index.html` loads `style.css`, `chat.css`, Leaflet `1.9.4`, and `<script type="module" src="/src/main.js">`. `main.js` bootstraps inside `DOMContentLoaded`.
- **Backend**: `backend/src/server.js` (`npm start` / `npm run dev`) mounts `cors`, `express.json({ limit: '512kb' })`, `morgan('dev')`, static client (`frontend/dist` if built, else `frontend/`), legacy `/css` & `/js`, `/api/v1` router, `/health` redirect, `/spectator` & `*` SPA fallback, and `errorHandler`, then listens on `config.port` (`5000`).

### 2.2 Frontend Modules (`frontend/src/`)

| Module | Key Exports & Responsibilities | Direct Dependencies |
|---|---|---|
| `main.js` (904 lines) | `initializeDOM()`, `setupEventHandlers()`, `fetchGeocoding()`, `reverseGeocode()`, `calculateAndDisplayRoutes()`, `selectRoute()`, `displaySafetyBreakdown()`, `checkUrlParameters()`, `checkActiveJourneyToResume()`, `initiateJourneyTracking()`, `shareLiveJourneyLink()`, `activateSOSOverlay()`, `triggerActiveSOS()`, `stopSOSMode()` | All `state`, `map`, `services`, `routing`, `tracking`, `sos`, `components`, `i18n`, `ChatWidget` |
| `state/State.js` | `AppState`, `MapState`, `RouteState`, `JourneyState`, `SOSState` | None |
| `config/constants.js` | `DEFAULT_CENTER` (`[16.5062, 80.6480]`), `DEFAULT_CONTACTS` (4 entries: Mom, Security, ERSS `100`, Women `181`) | None |
| `map/MapManager.js` | `MapManager.init(cb)`, `recenter(coords, zoom)`, `setTileStyle('google' \| 'dark')` | `State.js`, `constants.js` |
| `map/MarkerManager.js` | `registerMarkerMovedCallback(cb)`, `setSource()`, `setDestination()`, `updatePopup()`, `clearSearchMarkers()` | `State.js` |
| `map/LayerManager.js` | `toggleLayer(name, visible)`, `populateSafetyLayers(safetyData)` | `State.js` |
| `services/GeocodingService.js` | `search(q)`, `reverse(lat, lon)` (5-min `_queryCache`, max 200), `saveRecentSearch()` (`safepath_recent_searches`, max 8), `getRecentSearches()`, `clearRecentSearches()` | None |
| `services/RoutingService.js` | `getRoutes(source, dest)`, `getSafetyZones(coordinates)` | None |
| `services/LocationService.js` | `getCurrentLocation()` (Promise around `navigator.geolocation.getCurrentPosition`) | `State.js` (unused) |
| `services/ShareService.js` | `shareJourney(routeId, routes)`, `getSharedJourney(id)` | None |
| `routing/RouteController.js` | `findRoutes(src, dst, cb)`, `selectRoute(id, cb)`, `reset()` | `State.js`, `RoutingService.js`, `LayerManager.js`, `RouteRenderer.js` |
| `routing/RouteRenderer.js` | `drawRoutes(routes, selectedId, cb)`, `clearRoutes()` | `State.js` |
| `tracking/JourneyController.js` | `JourneyController.start()`, `stop()`, `checkProximityMilestones()`, `formatDuration(secs)` | `State.js`, `MapManager.js` |
| `sos/SOSController.js` | `initContacts()`, `getContacts()`, `addContact()`, `removeContact()`, `startCountdown()`, `cancelCountdown()`, `startEmergencySiren()`, `stopEmergencySiren()`, `toggleSirenMute()`, `logSOSAlert()`, `getSOSLogs()`, `playCountdownBeep()` | `State.js`, `constants.js` |
| `components/ToastComponent.js` | `ToastComponent.show(msg, duration=3000)` | None |
| `components/RouteCardComponent.js` | `RouteCardComponent.render(routes, selectedId, onClick)` | `JourneyController.js` (`formatDuration`) |
| `components/ContactComponent.js` | `ContactComponent.render(contacts, onDelete)` | None |
| `components/HistoryComponent.js` | `HistoryComponent.render(logs)` | None |
| `i18n/i18n.js` | `translations` (`en`, `hi`, `ta`, `kn`, `te`), `getTranslation()`, `setLanguage()`, `getCurrentLanguage()`, `translatePage()` | `State.js` |
| `chat/ChatWidget.js` | `mount()` — 3-level FAQ (`menu` -> `subquestions` -> `answer`) + support form | `faqData.js`, `ChatController.js` |
| `chat/faqData.js` | `FAQ_CATEGORIES` (5 categories, 25 Q&As) | None |
| `chat/ChatController.js` | `submitSupportRequest({ name, email, subject, description })` | None |

### 2.3 Backend Modules (`backend/src/`)

| Module | Key Exports & Responsibilities | Direct Dependencies |
|---|---|---|
| `server.js` | Express app setup, static serving, `/api/v1` mount, SPA fallback, `app.listen` | `config.js`, `logger.js`, `api.js`, `errorHandler.js` |
| `config/config.js` | `config` (`port`, `env`, `clientUrl`, `osrmBaseUrl`, `nominatimBaseUrl`) | `dotenv` |
| `routes/api.js` | `router` defining all 8 `/api/v1` endpoints | `validator.js`, all 4 controllers |
| `middleware/validator.js` | `validateQueryParams(params)`, `validateBodyParams(params)` | None |
| `middleware/errorHandler.js` | `errorHandler(err, req, res, next)` (hides 500 details in `production`) | `logger.js` |
| `utils/logger.js` | `logger.info()`, `error()`, `warn()` | None |
| `controllers/geocodeController.js` | `search(req, res, next)`, `reverse(req, res, next)` | `geocodeService.js` |
| `controllers/routingController.js` | `getRoutes(req, res, next)` | `routingService.js` |
| `controllers/safetyController.js` | `getSafetyZones(req, res, next)` | `routingService.js` |
| `controllers/sharingController.js` | `share(req, res, next)`, `getJourney(req, res, next)` | `sharingService.js` |
| `services/cacheService.js` | `cacheService` singleton (in-memory `Map`, max 1000 keys, FIFO eviction) | `logger.js` |
| `services/geocodeService.js` | `searchAddress(q)`, `reverseGeocode(lat, lon)` (1h cache, 10s timeout) | `config.js`, `logger.js`, `cacheService.js` |
| `services/routingService.js` | `calculateRoutes(src, dst)`, `getSafetyDataForRoute` (re-export) | `config.js`, `logger.js`, `safetyService.js`, `cacheService.js` |
| `services/safetyService.js` | `getDistance()`, `getSafetyDataForRoute()`, `evaluateRouteSafety()` | `logger.js` |
| `services/sharingService.js` | `registerSharedJourney(routeId, routes)`, `getSharedJourney(id)` | `logger.js` |

### 2.4 Environment Variables (`backend/.env.example`, `config.js`, `server.js`)
- `PORT` (default `5000`)
- `NODE_ENV` (default `'development'`)
- `CLIENT_URL` (default `'http://localhost:5173'`, unused in `server.js`)
- `CORS_ORIGIN` (default `'*'`, read directly in `server.js`)
- `OSRM_BASE_URL` (default `'https://router.projectosrm.org'`)
- `NOMINATIM_BASE_URL` (default `'https://nominatim.openstreetmap.org'`)

---

## 3. Exhaustive API Reference

### 3.1 Internal Backend REST APIs (`/api/v1`)

1. **`GET /api/v1/health`** (also `GET /health` -> 302 redirect)
   - **Handler**: Inline in `api.js`
   - **Response (`200`)**: `{ status: 'success', data: { status: 'healthy', timestamp, uptimeSeconds, environment } }`
2. **`GET /api/v1/geocode/search?q=<query>`**
   - **Middleware/Controller/Service**: `validateQueryParams(['q'])` -> `geocodeController.search` -> `geocodeService.searchAddress`
   - **Response (`200`)**: `{ status: 'success', data: [{ lat, lon, display_name, type, importance, place_id }] }`
   - **Errors**: `400` (missing/blank `q`), `429` (Nominatim rate limit), `502`/`503` (upstream HTTP/network), `504` (`10s` timeout)
3. **`GET /api/v1/geocode/reverse?lat=<lat>&lon=<lon>`**
   - **Middleware/Controller/Service**: `validateQueryParams(['lat', 'lon'])` -> `geocodeController.reverse` -> `geocodeService.reverseGeocode`
   - **Response (`200`)**: `{ status: 'success', data: { display_name, lat, lon, address } }` (gracefully falls back to coordinate string `{ display_name: "lat, lon", address: {} }` on `404`, timeout, or network error)
   - **Errors**: `400` (missing, `NaN`, or out of `[-90,90]`/`[-180,180]`), `429`, `502`/`503`
4. **`POST /api/v1/routes`**
   - **Middleware/Controller/Service**: `validateBodyParams(['source', 'destination'])` -> `routingController.getRoutes` -> `routingService.calculateRoutes`
   - **Request Body**: `{ source: [lat, lng], destination: [lat, lng] }`
   - **Response (`200`)**: `{ status: 'success', data: [{ id, name, distance, duration, coordinates, safetyScore, color, breakdown: { lighting, police, crowd, transit, traffic } }] }`
   - **Errors**: `400` (invalid array/bounds). Upstream OSRM errors never return 5xx; they trigger `getFallbackRoutes()`.
5. **`POST /api/v1/safety/zones`**
   - **Controller/Service**: `safetyController.getSafetyZones` -> `safetyService.getSafetyDataForRoute`
   - **Request Body**: `{ coordinates: [[lat, lng], ...] }`
   - **Response (`200`)**: `{ status: 'success', data: { police, lighting, transit, crowd, risk } }` (plus `center` if matched in `AP_CITIES_DATA`)
   - **Errors**: `400` if `coordinates` is not an array.
6. **`POST /api/v1/journeys/share`**
   - **Middleware/Controller/Service**: `validateBodyParams(['routeId', 'routes'])` -> `sharingController.share` -> `sharingService.registerSharedJourney`
   - **Request Body**: `{ routeId, routes }`
   - **Response (`200`)**: `{ status: 'success', data: { id: "TRK-XXXXXX", url: "/spectator?tripId=TRK-XXXXXX&routeId=..." } }`
7. **`GET /api/v1/journeys/:id`**
   - **Controller/Service**: `sharingController.getJourney` -> `sharingService.getSharedJourney`
   - **Response (`200`)**: `{ status: 'success', data: { id, routeId, routes, createdAt } }`
   - **Errors**: `404` if not in `activeTrips` `Map`.
8. **`POST /api/v1/support`**
   - **Middleware/Handler**: `validateBodyParams(['name', 'email', 'subject', 'description'])` -> inline in `api.js`
   - **Response (`200`)**: `{ status: 'success', data: { ticketId: "SP-<BASE36>", message: "..." } }`
   - **Errors**: `400` if email fails `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.

### 3.2 External & Browser APIs
- **OSRM**: `${config.osrmBaseUrl}/route/v1/foot/{sLng},{sLat};{dLng},{dLat}?geometries=geojson&overview=full&alternatives=true` (`6s` timeout, `5m` backend cache; coordinates swapped from `[lng, lat]` to `[lat, lng]`).
- **Nominatim**: `/search?q=...&format=jsonv2&limit=10&addressdetails=1&accept-language=en` and `/reverse?lat=...&lon=...&format=jsonv2&addressdetails=1&zoom=16` (`10s` timeout, `1h` backend cache, `5m` frontend cache, `400ms` debounce, min `2` chars, custom `User-Agent: SafeRouteNavigator/1.0 ...`).
- **Map Tiles**: Default OSM `https://tile.openstreetmap.org/{z}/{x}/{y}.png` (`maxZoom: 19`); Google toggle `https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}`.
- **Browser Geolocation**: `navigator.geolocation.getCurrentPosition` (default options) with fallback to `[16.5062, 80.6480]` (`Benz Circle, Vijayawada`).
- **Web Audio API**: `startEmergencySiren()` creates a `sawtooth` `OscillatorNode` (starting at `700 Hz`) through a `GainNode` (`0 -> 0.5` over `0.1s`), sweeping between `650 Hz` and `1050 Hz` every `400ms` (`0.35s` linear ramp). `playCountdownBeep(440, 0.1)` plays `440 Hz` sine beeps at `0.15` gain.

---

## 4. Deep Routing Engine Analysis

1. **How 3 Routes Are Produced (`backend/src/services/routingService.js`)**:
   - **Case A (OSRM returns 2–3 routes)**: All routes are evaluated by `evaluateRouteSafety()` and ranked by `orderRoutes()` (`Safest Route` = max `safetyScore`, `Fastest Route` = min `duration` of remaining, `Alternative Route` = others).
   - **Case B (OSRM returns 1 route)**: `createSimulatedAlternative()` synthesizes a 2nd route (so 2 total, not 3) by keeping endpoints fixed and shifting intermediate vertices by a half-sine arch:
     ```js
     const factor = Math.sin((i / coords.length) * Math.PI);
     [c[0] + 0.0022 * factor, c[1] - 0.0022 * factor]
     ```
     It scales `distance` and `duration` by `1.15`, and forces `safetyScore - 10`, `lighting - 15`, `police - 10`, `crowd - 20`, `transit - 5`, `traffic + 10`.
   - **Case C (OSRM fails/times out -> `getFallbackRoutes`)**: Returns 3 synthetic routes at `1.3 m/s` walking speed:
     - `Fastest Route`: 2-point straight line `[source, dest]`.
     - `Safest Route`: 4-point polyline with `+0.0010/-0.0008` and `+0.0008/-0.0010` midpoint offsets.
     - `Alternative Route`: 4-point polyline with `-0.0012/+0.0012` midpoint offsets.
     - Breakdowns are generated purely from bit-shifted `coordHash` offsets (not `evaluateRouteSafety`), and cached for `30s`.
2. **Root Cause of OSRM Failures**: `backend/src/config/config.js` (L8) and `backend/.env.example` (L16) default `OSRM_BASE_URL` to `https://router.projectosrm.org` — **missing the hyphen** in the real domain `https://router.project-osrm.org`. Every route request fails DNS resolution and falls back to `getFallbackRoutes()`.
3. **Root Cause of Routes Crossing Houses/Beaches**: Both `getFallbackRoutes()` (straight-line / 4-point chords) and `createSimulatedAlternative()` (`±0.0022°` ~240m geometric sine offset) ignore the road network and shift coordinates across buildings, private property, and water.
4. **Proposed Improvements**: Fix `OSRM_BASE_URL` to `https://router.project-osrm.org`, remove geometric vertex offsetting, and use a road-network engine (OSRM `alternatives=3` / Valhalla / GraphHopper with custom safety-weighted edge costs) for genuine road-snapped alternatives.

---

## 5. Complete Safety Scoring Mathematics

### 5.1 Database & Anchor Selection (`backend/src/services/safetyService.js`)
- **`AP_CITIES_DATA`**: Static fixtures for **7 Andhra Pradesh cities**: `vijayawada` (`[16.5062, 80.6480]`), `visakhapatnam` (`[17.6868, 83.2185]`), `kakinada` (`[16.9890, 82.2475]`), `tirupati` (`[13.6288, 79.4192]`), `guntur` (`[16.3067, 80.4365]`), `nellore` (`[14.4426, 79.9865]`), `kurnool` (`[15.8281, 78.0373]`).
- **Matching (`getClosestAPCity`)**: Inspects **only `routeCoords[0]`** using squared Euclidean degree distance. If `minDistanceSq < 0.08` (~31 km), returns that city's static dataset. Otherwise `getSafetyDataForRoute()` synthesizes 2 police posts, up to 6 lights, 2 transit stops, 3 crowd zones (`80`, `88`, `28`), and 1 high-risk zone relative to `start`, `mid`, `end`.

### 5.2 `evaluateRouteSafety(coordinates, safetyData)`
- **Sampling**: `sampleRate = Math.max(1, Math.floor(coordinates.length / 15))`, yielding $S$ samples (`samplesCount`).
- **Per-Sample Rules (Haversine `getDistance` in meters, $R = 6,371,000$)**:
  - **Police**: `< 200m` (+1.0), `< 450m` (+0.5)
  - **Lighting**: `< 120m` (+1.0), `< 250m` (+0.4)
  - **Transit**: `< 200m` (+1.0), `< 400m` (+0.4)
  - **Crowd**: Default `activeCrowdValue = 50`; if inside `zone.radius`, sets `activeCrowdValue = zone.value`. Maps `< 35` -> `15`, `>= 75` -> `95`, `>= 50` -> `85`, else `50`.
  - **High-Risk Penalty**: For every risk zone containing the sample (`dist < zone.radius`), `highRiskPenalty += 30` (accumulated **per sample**).
- **Deterministic Perturbations**: `coordHash = Math.round((|lat_0 + lat_{N-1}| + |lng_0 + lng_{N-1}|) * 100000)`.
  - `lightingScore` = `clamp(10, 100, round(lightingPoints/S * 100) + (coordHash % 16) - 8)`
  - `policeScore` = `clamp(5, 100, round(policePoints/S * 100) + ((coordHash >> 1) % 11) - 5)`
  - `transitScore` = `clamp(10, 100, round(transitPoints/S * 100) + ((coordHash >> 2) % 13) - 6)`
  - `crowdScore` = `clamp(10, 100, round(crowdScoreSum/S) + ((coordHash >> 3) % 15) - 7)`
  - `trafficScore` = `clamp(10, 95, round(90 - crowdScore * 0.15) + ((coordHash >> 4) % 9) - 4)`
- **Final Weighted Formula**:
  $$\text{baseScore} = 0.35 \cdot \text{lightingScore} + 0.25 \cdot \text{crowdScore} + 0.20 \cdot \text{policeScore} + 0.10 \cdot \text{transitScore} + 0.10 \cdot \text{trafficScore}$$
  $$\text{finalScore} = \max\big(10, \min\big(99, \operatorname{round}(\text{baseScore} - \text{highRiskPenalty})\big)\big)$$
- **Worked Example (Score = 79)**: With `lightingScore = 82`, `crowdScore = 79`, `policeScore = 75`, `transitScore = 70`, `trafficScore = 85`, `highRiskPenalty = 0`: $(82 \times 0.35) + (79 \times 0.25) + (75 \times 0.20) + (70 \times 0.10) + (85 \times 0.10) = 28.70 + 19.75 + 15.00 + 7.00 + 8.50 = 78.95 \rightarrow \mathbf{79}$.

### 5.3 UI Thresholds
- **Route Card Badge (`RouteCardComponent.js`) & Breakdown Pill (`main.js`)**: `< 50` danger (red), `50..79` caution (amber), `>= 80` safe (green).
- **Factor Labels (`main.js:setFactor`)**: `> 75` high, `51..75` mid, `<= 50` low.
- **Progress Bar Color (`main.js:getScoreColor`)**: `> 75` `--color-safe`, `46..75` `--color-caution`, `<= 45` `--color-danger` *(note: 46–50 renders yellow bar with red/low label)*.

---

## 6. UI/UX Data Provenance

- **Route Cards (`Safest Route 79%`, `Fastest Route 53%`, `Alternative Route 40%`)**: `RouteCardComponent.render()` receives `RouteState.routes` from `POST /api/v1/routes`. It displays `route.name`, walking time (`formatDuration(route.duration)`), vehicle time (`formatDuration(Math.round(route.duration / 5.5))`), distance (`(route.distance / 1000).toFixed(1)` km), and circular badge `${route.safetyScore}%`.
- **Breakdown Bars**: Rendered by `displaySafetyBreakdown(route)` in `main.js` — each bar width is `${score}%` from `route.breakdown.{lighting,crowd,police,transit,traffic}`.
- **Start Safest Journey Flow**: `#btn-start-journey` -> `initiateJourneyTracking()` -> switches to `#tracking-tab` -> `JourneyController.start()` interpolates `route.coordinates` into ~25 steps over `300,000 ms` (5 min), persists `safepath_active_journey` in `localStorage`, and triggers proximity alerts (`<100m` police, `<80m` lighting/transit).
- **SOS Mismatch**: `#btn-sos-trigger` says `"Press and Hold"` (`index.html:190`) and `faqData.js` says 5-second countdown, but `main.js:268` binds a plain `click` event with a **3-second** countdown (`SOSController.startCountdown(3, ...)`).
- **i18n**: `i18n.js` & `index.html` support **5 languages** (`en`, `hi`, `ta`, `kn`, `te`) via `[data-i18n]` (though `faqData.js` claims 3 languages, and toasts/chat/route names remain English).
- **ChatWidget**: Self-contained 3-level FAQ (`FAQ_CATEGORIES` -> subquestions -> answer) + support ticket form (`POST /api/v1/support`). Zero AI/WebLLM.

---

## 7. Graphical Representation of Safety Data (10 Academic Charts)

**Current UI Support**: Currently, the UI only renders **5 horizontal CSS progress bars** (`#bar-lighting`, `#bar-crowd`, `#bar-police`, `#bar-transit`, `#bar-traffic`), **route score badges**, and **Leaflet map overlays** (markers + `L.circle` zones). There is no charting library installed.

**Recommended 10 Charts (Data Source, Axes & Calculations)**:

| # | Chart Type | Data Required & Source | Axes / Dimensions & Calculation |
|---|---|---|---|
| 1 | **Grouped Bar Chart** | `routes[].breakdown` (`lighting`, `crowd`, `police`, `transit`, `traffic`) from `POST /api/v1/routes` | X: 5 safety factors; Y: Sub-score `0–100`; Series: Safest vs. Fastest vs. Alternative |
| 2 | **Radar / Spider Chart** | `route.breakdown` (5 factors) for each route | 5 radial axes (`0–100`) comparing multi-factor safety footprint per route |
| 3 | **Stacked Horizontal Bar (Weighted Contribution)** | `route.breakdown` × weights (`0.35, 0.25, 0.20, 0.10, 0.10`) | X: Weighted points (`0–100`); Y: Route names; shows exact contribution of each factor to `baseScore` |
| 4 | **Scatter Plot (Safety vs. Duration/Distance)** | `routes[].{safetyScore, duration, distance}` | X: Duration (min) or Distance (km); Y: `safetyScore` (`10–99`); illustrates trade-off |
| 5 | **Route Elevation/Safety Profile Line Chart** | Per-sample proximity/risk along `route.coordinates` (requires exposing per-sample array from `evaluateRouteSafety`) | X: Cumulative distance (km); Y: Local segment safety (`0–100`) with red dips at `highRiskPenalty` zones |
| 6 | **Donut / Pie Chart (Weight Distribution)** | Static model weights (`35%` Lighting, `25%` Crowd, `20%` Police, `10%` Transit, `10%` Traffic) | Shows algorithm priority weights for women's/pedestrian safety |
| 7 | **City Safety Asset Bar Chart** | `AP_CITIES_DATA[city]` counts (`police.length`, `lighting.length`, `transit.length`, `crowd.length`, `risk.length`) | X: 7 AP cities; Y: Fixture count per category |
| 8 | **Crowd Density Bubble Chart** | `safetyData.crowd[]` (`name`, `value`, `radius`) | X/Y: Coordinates or category; Bubble size: `radius` (m); Color: `value` (`28–92`) |
| 9 | **Penalty Impact Waterfall Chart** | `baseScore`, `highRiskPenalty` (`-30` per sample), `finalScore` | Shows how risk-zone intersections pull `baseScore` down to `finalScore` |
| 10 | **API Latency & Cache Hit Bar/Line Chart** | Backend `cacheService` hits vs. OSRM/Nominatim response times (requires instrumenting `logger`/metrics) | X: Endpoint/Time; Y: Latency (ms) & Cache Hit % |

---

## 8. Honest Implementation Status Matrix & Prioritized Audit Summary

### 8.1 Implementation Status Matrix

| Feature | Status | Reality in Code |
|---|---|---|
| **Address Search & Reverse Geocode** | **Functional** | Proxied via `/api/v1/geocode/*` to Nominatim with 1h backend / 5m frontend cache |
| **Pedestrian Routing (OSRM)** | **Broken by Default (Typo)** | `router.projectosrm.org` missing hyphen -> triggers `getFallbackRoutes()` straight/4-pt lines |
| **Alternative Route Generation** | **Simulated** | `createSimulatedAlternative()` uses `±0.0022°` sine wave; `getFallbackRoutes()` uses 4-pt offsets |
| **Safety Data & Scoring** | **Simulated / Static** | Hardcoded for 7 AP cities (`AP_CITIES_DATA`), synthetic elsewhere; `coordHash` perturbations; derived traffic |
| **SOS Siren & Countdown** | **Functional (Local)** | Web Audio sawtooth siren + 3s countdown (label says "Press and Hold", code binds `click`) |
| **SOS SMS / Authority Alert** | **Simulated (DOM Only)** | Writes `"Alert SMS dispatched"` to DOM; no backend endpoint or SMS gateway |
| **Emergency Contacts & SOS Logs** | **Local-Only** | Stored in `localStorage` (`safepath_contacts`, `safepath_sos_logs`); lost if cleared |
| **Live Journey Tracking** | **Simulated (Local)** | 25-step interpolation over 5 minutes in `JourneyController.js`; no live GPS stream |
| **Journey Sharing (`/spectator`)** | **Partial (In-Memory)** | Static snapshot in `activeTrips` `Map` (lost on restart); no WebSocket/live updates |
| **Multilingual UI (`i18n`)** | **Functional (5 Langs)** | `en`, `hi`, `ta`, `kn`, `te` for `[data-i18n]` + breakdown; toasts/chat/route names English-only |
| **FAQ Chatbot & Support Form** | **Functional (Local/Log)** | 3-level static FAQ; `/api/v1/support` logs ticket to server console only |

### 8.2 Prioritized Audit Summary
- **P0 (Critical)**:
  1. Fix `OSRM_BASE_URL` typo (`router.projectosrm.org` -> `router.project-osrm.org`).
  2. Eliminate geometric vertex offsetting (`createSimulatedAlternative`, `getFallbackRoutes`) so routes never cross buildings/beaches.
  3. Replace simulated safety data (or clearly label demo data) and implement real SOS SMS/alert backend (`POST /api/v1/sos`) + actual press-and-hold gesture.
- **P1 (Important)**:
  1. Replace in-memory `activeTrips` & `cacheService` `Map`s with persistent storage (Redis/SQLite/Postgres).
  2. Add WebSocket/polling for real-time spectator GPS updates and journey completion sync.
  3. Remove arbitrary `coordHash` perturbations, integrate real traffic/lighting/crime feeds, and check full route path (not just `routeCoords[0]`) for city matching.
  4. Add server-side 1 req/s Nominatim rate-limiter queue and lock down `CORS_ORIGIN=*`.
- **P2 (Improvements)**: Add schema/bounds validation on `/safety/zones`, `/journeys/share`, `/support`; unify `getScoreColor` (`>45`) vs `setFactor` (`>50`) vs `RouteCardComponent` (`<50`) thresholds; separate `transit` from `lightingLayer` and add `highRiskLayer` toggle; sanitize `innerHTML` interpolations.
- **P3 (Optional)**: Fix `faqData.js` copy drift (5 languages, 3s countdown, "SafePath" naming); add unit/integration tests; remove or restore `backend/verify.ps1`.

---

## 9. Viva Defence Cheat-Sheet

1. **How is the 79% safety score calculated?**
   > "The backend samples up to ~15 points along the route (`sampleRate = max(1, floor(len / 15))`), scores proximity to police (`<200m`/`<450m`), lighting (`<120m`/`<250m`), transit (`<200m`/`<400m`), and crowd zones, applies a `-30` penalty per sample inside a risk zone, and computes `0.35*lighting + 0.25*crowd + 0.20*police + 0.10*transit + 0.10*traffic` clamped to `[10, 99]`."
2. **How are three routes generated?**
   > "The backend queries OSRM's `foot` profile with `alternatives=true`. If OSRM returns 2–3 routes, they are ranked Safest, Fastest, and Alternative. If OSRM returns 1 route, `createSimulatedAlternative()` creates a second curve. If OSRM fails—which currently happens by default due to a missing hyphen in `router.projectosrm.org`—`getFallbackRoutes()` generates 3 synthetic routes."
3. **Why does a route sometimes pass through buildings?**
   > "Two reasons in `routingService.js`: first, the `router.projectosrm.org` typo triggers `getFallbackRoutes()`, which draws straight-line or 4-point chords ignoring streets; second, when OSRM returns 1 route, `createSimulatedAlternative()` shifts intermediate points by a `±0.0022°` sine wave without snapping back to roads."
4. **Is the crowd density / safety data real-time?**
   > "No. `safetyService.js` uses a static `AP_CITIES_DATA` dictionary for 7 Andhra Pradesh cities and a deterministic synthetic generator outside those cities. Traffic score is derived from `90 - crowdScore * 0.15` plus a coordinate hash."
5. **What happens to shared journeys if the server restarts?**
   > "Shared journeys are stored in an in-memory `Map` (`activeTrips` in `sharingService.js`), so restarting Node.js clears all `TRK-XXXXXX` links and spectators receive `404`. Also, the spectator view runs a local 25-step interpolation rather than streaming live GPS."
6. **What OSRM routing profile is used?**
   > "The `foot` (pedestrian walking) profile (`/route/v1/foot/...`) with `geometries=geojson`, `overview=full`, and `alternatives=true`. On the frontend route card, driving time is simply estimated as `duration / 5.5`."
7. **How does the emergency siren work?**
   > "Client-side via the Web Audio API in `SOSController.js`. It creates a `sawtooth` `OscillatorNode` through a `GainNode` at `0.5` gain and alternates frequency between `650 Hz` and `1050 Hz` every `400ms`—requiring zero external audio files."

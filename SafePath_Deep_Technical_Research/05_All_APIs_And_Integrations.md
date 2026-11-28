# 05 — External APIs, Browser APIs & Third-Party Integrations

This document provides an exhaustive technical reference for every external API, CDN, and browser Web API integrated into **SafePath (SafeRoute Navigator)**, verified directly against the source code.

---

## Summary Inventory

| # | Integration / API | Layer | Purpose | Source File(s) |
|---|---|---|---|---|
| 1 | **OSRM** (`router.projectosrm.org`) | Backend | Pedestrian (`foot`) route calculation & geometry | `backend/src/config/config.js`, `backend/src/services/routingService.js` |
| 2 | **Nominatim** (`nominatim.openstreetmap.org`) | Backend (proxied) | Forward address search & reverse geocoding | `backend/src/services/geocodeService.js`, `backend/src/controllers/geocodeController.js`, `frontend/src/services/GeocodingService.js` |
| 3 | **OpenStreetMap Tiles** & **Google Tiles** | Frontend | Base map raster tile rendering | `frontend/src/map/MapManager.js` |
| 4 | **Browser Geolocation API** | Frontend | Current GPS position detection | `frontend/src/services/LocationService.js`, `frontend/src/main.js` |
| 5 | **Web Audio API** | Frontend | Emergency SOS siren & countdown beep synthesis | `frontend/src/sos/SOSController.js` |
| 6 | **Leaflet.js v1.9.4** (unpkg CDN) | Frontend | Interactive map, markers, polylines, circles | `frontend/index.html`, `frontend/src/map/*.js`, `frontend/src/routing/*.js`, `frontend/src/tracking/JourneyController.js` |
| 7 | **FontAwesome v6.4.0** (cdnjs) & **Google Fonts** | Frontend | UI icons (`Inter`, `Outfit` fonts) | `frontend/index.html` |
| 8 | **Clipboard, Storage & `tel:` Web APIs** | Frontend | Share link copy, persistence, emergency dialing | `frontend/src/main.js`, `frontend/src/sos/SOSController.js`, `frontend/index.html` |

---

## 1. OSRM (Open Source Routing Machine)

### Configuration & Endpoint
- **Base URL** (`backend/src/config/config.js:8`, `backend/.env.example:16`):
  ```js
  osrmBaseUrl: process.env.OSRM_BASE_URL || 'https://router.projectosrm.org'
  ```
  > **Note:** The default URL in `config.js` and `.env.example` uses `router.projectosrm.org` (without the hyphen in `project-osrm.org`).
- **Endpoint Path** (`backend/src/services/routingService.js:37`):
  ```
  /route/v1/foot/{sourceLng},{sourceLat};{destLng},{destLat}
  ```
- **Routing Profile**: `foot` (pedestrian walking routes).

### Coordinate Format & Query Parameters
- **Internal App Format**: `[lat, lng]` (`sourceCoords[0]` = latitude, `sourceCoords[1]` = longitude).
- **OSRM URL Format**: `{lng},{lat}` separated by `;`:
  ```js
  const sourceLngLat = `${sLng},${sLat}`;
  const destLngLat = `${dLng},${dLat}`;
  ```
- **Query Parameters**:
  | Parameter | Value | Purpose |
  |---|---|---|
  | `geometries` | `geojson` | Returns route geometry as GeoJSON `LineString` coordinate arrays |
  | `overview` | `full` | Returns the full-resolution route geometry (not simplified) |
  | `alternatives` | `true` | Requests alternative walking paths in addition to the primary route |

### Full Sample Request URL
```text
https://router.projectosrm.org/route/v1/foot/80.648,16.5062;80.658,16.5162?geometries=geojson&overview=full&alternatives=true
```

### Response Structure & Processing
OSRM returns a JSON payload containing `routes[]` (and standard `legs[]`, `waypoints[]`). `routingService.js` consumes the following fields:
- `data.routes[]`: Array of route objects.
  - `route.geometry.coordinates`: Array of `[lng, lat]` pairs.
  - `route.distance`: Total route distance in **meters** (number).
  - `route.duration`: Estimated walking duration in **seconds** (number).

#### Coordinate Conversion (`routingService.js:54, 58`)
OSRM returns GeoJSON coordinates in `[lng, lat]` order, whereas Leaflet expects `[lat, lng]`. SafePath swaps each pair immediately upon receipt:
```js
const coordinates = route.geometry.coordinates.map(c => [c[1], c[0]]);
```

#### Distance & Duration Usage
1. **Backend (`routingService.js`)**:
   - Stored as `distance` (meters) and `duration` (seconds) on each processed route object.
   - `orderRoutes()` selects the `"Safest Route"` (highest `safetyScore`), then selects `"Fastest Route"` from the remaining routes by lowest `duration`, and labels any others `"Alternative Route"`.
2. **Frontend Route Cards (`frontend/src/components/RouteCardComponent.js:11-13`)**:
   - Distance: `(route.distance / 1000).toFixed(1)` km.
   - Walking ETA: `formatDuration(route.duration)`.
   - Vehicle ETA: `formatDuration(Math.round(route.duration / 5.5))` (estimated 5.5x faster than walking).
3. **Frontend Live Tracking (`frontend/src/tracking/JourneyController.js:114-115`)**:
   - Remaining ETA: `Math.round(route.duration * pctRemaining)` formatted via `formatDuration()`.

### Timeout, Error Handling & Fallback
- **Timeout**: `AbortSignal.timeout(6000)` (**6,000 ms / 6 seconds**) on `fetch(url, ...)`.
- **Validation**: Rejects with HTTP `400` if coordinates are non-arrays, wrong length, `NaN`, or outside `[-90, 90]` / `[-180, 180]`.
- **Single-Route Augmentation**: If OSRM returns only 1 route (`processedRoutes.length === 1`), `createSimulatedAlternative()` synthesizes a second `"Alternative Route"` by applying a sine-wave coordinate offset (`offsetLat = 0.0022`, `offsetLng = 0.0022`), scaling `distance` and `duration` by `1.15`, and reducing safety breakdown scores.
- **Error / Offline Fallback**: Any non-2xx HTTP status, empty `data.routes`, network error, or timeout is caught in `calculateRoutes()` and triggers `getFallbackRoutes(sourceCoords, destCoords)`:
  - Generates 3 offline simulated routes (`Safest Route`, `Fastest Route`, `Alternative Route`) using Haversine distance (`getDistance`) and a `1.3 m/s` walking speed.
  - Cached with a **30-second TTL** (`30000` ms), vs. **5-minute TTL** (`300000` ms) for live OSRM responses.

### Rate Limits & Caching
- **OSRM Public Demo Policy**: Intended for interactive single-user testing/demo use; prohibits bulk scraping or heavy automated traffic.
- **SafePath Mitigation**: `cacheService` caches successful route responses for **5 minutes (`300,000` ms)** under key `route:{sLat.toFixed(5)},{sLng.toFixed(5)}:{dLat.toFixed(5)},{dLng.toFixed(5)}`.

---

## 2. Nominatim (OpenStreetMap Geocoding)

The frontend never calls Nominatim directly; it calls the SafePath backend proxy (`/api/v1/geocode/*`), which forwards requests to Nominatim.

### Base URL & Proxy Endpoints
- **Nominatim Base URL** (`backend/src/config/config.js:9`):
  ```js
  nominatimBaseUrl: process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org'
  ```
- **Frontend Proxy Calls** (`frontend/src/services/GeocodingService.js`):
  - `GET /api/v1/geocode/search?q=${encodeURIComponent(query.trim())}` (`AbortSignal.timeout(8000)`)
  - `GET /api/v1/geocode/reverse?lat=${lat}&lon=${lon}` (`AbortSignal.timeout(8000)`)

### Search Endpoint (`/search`)
Constructed in `backend/src/services/geocodeService.js:36-44` using `URLSearchParams`:
| Parameter | Value | Notes |
|---|---|---|
| `q` | `query.trim()` | Trimmed user search string |
| `format` | `'jsonv2'` | Richer JSON v2 output format |
| `limit` | `'10'` | Max 10 results returned from Nominatim |
| `addressdetails` | `'1'` | Include structured address breakdown |
| `accept-language` | `'en'` | Preferred result language |

*(Note: `countrycodes`, `viewbox`, and `bounded` are **not** used.)*

**Full Sample Request:**
```text
https://nominatim.openstreetmap.org/search?q=Benz+Circle+Vijayawada&format=jsonv2&limit=10&addressdetails=1&accept-language=en
```

### Reverse Endpoint (`/reverse`)
Constructed in `backend/src/services/geocodeService.js:140-148` using `URLSearchParams`:
| Parameter | Value | Notes |
|---|---|---|
| `lat` | `latitude.toString()` | Validated `[-90, 90]` |
| `lon` | `longitude.toString()` | Validated `[-180, 180]` |
| `format` | `'jsonv2'` | JSON v2 output format |
| `addressdetails` | `'1'` | Include structured address object |
| `zoom` | `'16'` | Street/major-road level detail |

**Full Sample Request:**
```text
https://nominatim.openstreetmap.org/reverse?lat=16.5062&lon=80.648&format=jsonv2&addressdetails=1&zoom=16
```

### Response Structure & Coordinate Conversion
- **Search Response**: Backend normalizes each array item (`geocodeService.js:83-90`) to:
  ```js
  {
    lat: item.lat,           // String latitude
    lon: item.lon,           // String longitude
    display_name: item.display_name,
    type: item.type || item.category || '',
    importance: item.importance || 0,
    place_id: item.place_id
  }
  ```
- **Reverse Response**: Backend extracts (`geocodeService.js:190-195`):
  ```js
  {
    display_name: data.display_name,
    lat: data.lat,
    lon: data.lon,
    address: data.address || {}
  }
  ```
- **Coordinate Conversion** (`frontend/src/main.js:372, 411`):
  ```js
  const coords = [parseFloat(item.lat), parseFloat(item.lon)];
  ```
- **Display Formatting** (`main.js:407-409, 434-435`): Autocomplete items show the first 3 comma-separated parts of `display_name`; selected/reverse-geocoded inputs show the first 2 comma-separated parts.

### Autocomplete Behavior (`frontend/src/main.js:165-201, 381-424`)
- **Debounce Timing**: `400` ms (`setTimeout(..., 400)`).
- **Minimum Characters**: `2` characters (`if (query.length < 2)` hides suggestions; enforced in both `main.js` and `GeocodingService.search()`).
- **Recent Searches**: Focusing an input with `< 2` characters displays up to 5 recent entries from `localStorage` (`safepath_recent_searches`, max 8 stored).
- **Deduplication & Cap**: Deduplicates results by `display_name` and renders up to `8` items (`unique.slice(0, 8)`).

### User-Agent Header & Rate Limit Policy
- **Headers Sent (`geocodeService.js:9-13`)**:
  ```js
  const NOMINATIM_HEADERS = {
    'User-Agent': 'SafeRouteNavigator/1.0 (educational project; contact: support@saferoute.local)',
    'Accept': 'application/json',
    'Accept-Language': 'en,hi,ta,kn,te'
  };
  ```
- **Rate Limit Policy (1 req/sec)**: Nominatim's public Usage Policy enforces an absolute maximum of **1 request per second** and requires a custom `User-Agent`. SafePath mitigates rate limits via:
  1. Frontend 400 ms input debounce.
  2. Frontend in-memory `_queryCache` (`Map`, max 200 entries, **5-minute TTL** `300,000` ms).
  3. Backend `cacheService` (**1-hour TTL** `3600 * 1000` ms).
  4. Explicit HTTP `429` detection returning status `429` with a rate-limit message.

### Error Handling
- **Timeout**: `AbortController` with `NOMINATIM_TIMEOUT_MS = 10000` (**10 seconds**).
  - `/search`: Returns HTTP `504` on timeout, `429` on rate limit, `503`/`502` on upstream HTTP/network errors.
  - `/reverse`: Returns HTTP `429` on rate limit and `503`/`502` on non-404 HTTP errors; returns a graceful coordinate-string fallback (`{ display_name: "16.50620, 80.64800", address: {} }`) on `404` (4 decimals), timeout (5 decimals), or unexpected errors (5 decimals).
- **Frontend**: `fetchGeocoding()` displays `"Search unavailable. Try again."` in the dropdown; `reverseGeocode()` logs a `console.warn` without interrupting marker placement.

---

## 3. OpenStreetMap Tiles (& Google Maps Style Option)

Initialized in `MapManager.init()` (`frontend/src/map/MapManager.js:14-17`):
- **Tile URL Template**: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`
- **Attribution Text**: `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors`
- **Max Zoom**: `19` (`maxZoom: 19`)

### Dynamic Tile Style Switching (`MapManager.setTileStyle`, lines 47-58)
Controlled by `#toggle-google-tiles` in the Settings tab (`main.js:327-332`):
- **`'google'`**: `https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}` with attribution `Map data &copy; Google`.
- **`'dark'` (default)**: Reverts to `https://tile.openstreetmap.org/{z}/{x}/{y}.png`.

---

## 4. Browser Geolocation API

- **Trigger (`frontend/src/main.js:211-235`)**: Clicking `#btn-locate-source` (crosshair button inside the Starting Point input).
- **Handler Function**: `LocationService.getCurrentLocation()` in `frontend/src/services/LocationService.js:4-19`.
- **Options Passed to `navigator.geolocation.getCurrentPosition`**: **None** — only the success and error callbacks are passed, so browser defaults apply (`enableHighAccuracy: false`, `timeout: Infinity`, `maximumAge: 0`).
- **Coordinate Processing**:
  1. Resolves `[pos.coords.latitude, pos.coords.longitude]`.
  2. Sets `MapState.sourceCoords = latlng`, `MapState.sourceAddress = 'My Location'`, `sourceInput.value = 'My Location'`.
  3. Places a draggable source marker (`MarkerManager.setSource(latlng, 'My Location')`) and centers map at zoom `15` (`MapManager.recenter(latlng, 15)`).
  4. Calls `reverseGeocode(latlng, 'source')` to populate the street address.
- **Error Handling**:
  - If `navigator.geolocation` is undefined, rejects with `Error('Geolocation not supported by this browser')`.
  - Any `getCurrentPosition` error (`PERMISSION_DENIED`, `POSITION_UNAVAILABLE`, `TIMEOUT`) rejects the promise with `err`.
  - `main.js` catches all rejections uniformly, logs a warning, shows toast `'Location denied. Placing marker at Vijayawada.'`, and falls back to `[16.5062, 80.6480]` (`'Benz Circle, Vijayawada'`).

---

## 5. Web Audio API (Emergency Siren & Countdown Beeps)

Implemented in `frontend/src/sos/SOSController.js:83-134, 163-180` using `window.AudioContext || window.webkitAudioContext`:

### Emergency Siren (`startEmergencySiren`)
- **OscillatorNode**:
  - `type`: `'sawtooth'`
  - Initial frequency: `700` Hz (`setValueAtTime(700, audioCtx.currentTime)`)
- **Frequency Sweep & Timing**:
  - A `setInterval` runs every **`400` ms**, alternating `toggle` between `false` and `true`.
  - Sweeps linearly between **`1050` Hz** and **`650` Hz** over **`0.35` seconds** using `oscillator.frequency.linearRampToValueAtTime(targetFreq, audioCtx.currentTime + 0.35)`.
- **GainNode Settings**:
  - Starts at `0` (`setValueAtTime(0, currentTime)`) and linearly ramps to **`0.5`** over **`0.1` seconds** (`linearRampToValueAtTime(0.5, currentTime + 0.1)`), connected to `audioCtx.destination`.
- **AudioContext Lifecycle**:
  - Lazily instantiated and stored on `SOSState.audioCtx`.
  - Calls `SOSState.audioCtx.resume()` if `state === 'suspended'`.
  - `stopEmergencySiren()` clears `SOSState.sirenInterval`, calls `oscillator.stop()` and `.disconnect()`, disconnects `gainNode`, and nulls both references while keeping `SOSState.audioCtx` open for future activations.

### Countdown Beep (`playCountdownBeep`)
- Triggered each second during the 3-second SOS countdown (`440` Hz, `0.1` s duration).
- Creates a temporary `AudioContext` (`tempCtx`), default `OscillatorNode` (`sine`), `GainNode` gain `0.15`, stops at `currentTime + duration`, and closes `tempCtx` after `duration * 1000 + 100` ms.

---

## 6. Leaflet.js (CDN)

- **Version**: **`1.9.4`** (`frontend/index.html:17, 414`)
  - CSS: `https://unpkg.com/leaflet@1.9.4/dist/leaflet.css`
  - JS: `https://unpkg.com/leaflet@1.9.4/dist/leaflet.js`
- **Leaflet Classes & Methods Used**:
  - `L.map('map', { zoomControl: false }).setView(DEFAULT_CENTER, 14)` (`MapManager.js`)
  - `L.tileLayer(...)` & `L.control.zoom({ position: 'bottomright' })` (`MapManager.js`)
  - `L.layerGroup()`: `policeLayer`, `lightingLayer`, `crowdLayer`, `highRiskLayer`, `routeLayer` (`MapManager.js`)
  - `L.marker(latlng, { icon, draggable: true })` (`MarkerManager.js`) and `L.marker(coords, { icon })` (`LayerManager.js`, `JourneyController.js`)
  - `L.polyline(route.coordinates, { color, weight, opacity, lineJoin: 'round' })` (`RouteRenderer.js`)
  - `L.circle(zone.coords, { radius, color, fillColor, fillOpacity, weight, dashArray })` (`LayerManager.js`)
  - `L.divIcon({ className: 'safety-marker', html, iconSize, iconAnchor })` (`MarkerManager.js`, `LayerManager.js`, `JourneyController.js`)
  - `L.latLngBounds([source, destination])` & `mapInstance.fitBounds(bounds, { padding: [50, 50] })` (`RouteController.js`)
- **Route Polylines (`RouteRenderer.js:8-31`)**:
  - Selected route: `weight: 6`, `opacity: 0.9`, `color: route.color`, plus `polyline.bringToFront()`.
  - Unselected routes: `weight: 4`, `opacity: 0.45`, `color: "#64748b"`.
  - Clicking any polyline invokes `onRouteSelectCallback(route.id)`.
- **Marker Styling (`MarkerManager.js`, `LayerManager.js`, `JourneyController.js`)**:
  - Uses `L.divIcon` with `className: 'safety-marker'`, `iconSize: [32, 32]`, `iconAnchor: [16, 16]` (live walker marker uses `[24, 24]` / `[12, 12]`), wrapping FontAwesome `<i>` icons inside `.marker-inner`.
- **Danger & Crowd Zone Circles (`LayerManager.js:74-103`)**:
  - **Crowd Zones**: `L.circle` with `fillOpacity: 0.12`, `weight: 1.5`, `dashArray: '3, 5'`; color `#eab308` (`High`), `#f59e0b` (default/Medium), `#a855f7` (`Low`).
  - **High-Risk Zones**: `L.circle` with `color: '#ef4444'`, `fillColor: '#ef4444'`, `fillOpacity: 0.25`, `weight: 2`, `dashArray: '5, 5'`.

---

## 7. Other CDNs, Browser APIs & Internal Endpoints

### External CDNs (`frontend/index.html:9-14`)
- **Google Fonts**:
  - Preconnects: `https://fonts.googleapis.com`, `https://fonts.gstatic.com` (`crossorigin`)
  - Stylesheet: `https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800&display=swap`
- **FontAwesome**:
  - `https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css` (v6.4.0)

### Browser Web APIs
- **Clipboard API** (`frontend/src/main.js:808-823`): Uses `navigator.clipboard.writeText(absoluteUrl)` to copy spectator tracking links, with a hidden `<textarea>` + `document.execCommand('copy')` fallback.
- **Web Storage (`localStorage`)**:
  - `safepath_recent_searches` (`GeocodingService.js`)
  - `safepath_active_journey` (`JourneyController.js`, `main.js`)
  - `safepath_contacts` & `safepath_sos_logs` (`SOSController.js`)
- **`tel:` URI Links** (`frontend/index.html:203-218`): Direct dialer links `tel:100` (Police/ERSS), `tel:181` (Women Helpline), `tel:108` (Ambulance), `tel:101` (Fire Services).

### Internal Backend REST APIs Called by Frontend
Proxied in development via Vite (`frontend/vite.config.js:8-11`: `/api/v1` → `http://localhost:5000`):
- `GET /api/v1/geocode/search?q=...` (`GeocodingService.js`)
- `GET /api/v1/geocode/reverse?lat=...&lon=...` (`GeocodingService.js`)
- `POST /api/v1/routes` (`RoutingService.js`)
- `POST /api/v1/safety/zones` (`RoutingService.js`)
- `POST /api/v1/journeys/share` & `GET /api/v1/journeys/:id` (`ShareService.js`)
- `POST /api/v1/support` (`ChatController.js`)

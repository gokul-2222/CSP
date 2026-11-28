# SafePath Frontend Complete Technical Analysis

> **Scope:** Exhaustive file-by-file analysis of `C:\Users\rites\Desktop\SF\frontend`, execution tracing from user action to UI render, and deep traces of Route Card rendering and Safety Breakdown thresholds. Every claim is grounded directly in the source files read.

---

## 1. File-by-File Technical Analysis

### 1.1 `frontend/index.html` (419 lines)
1. **Purpose:** Defines the single-page application shell, external CDN dependencies (Google Fonts `Inter`/`Outfit`, FontAwesome 6.4.0, Leaflet 1.9.4 CSS/JS), sidebar navigation tabs, map container, toast banner, and full-screen SOS overlays.
2. **Exports:** None (HTML document). Loads `/src/styles/style.css`, `/src/styles/chat.css`, Leaflet JS (`unpkg.com/leaflet@1.9.4`), and `/src/main.js` as an ES module (`type="module"`).
3. **API Calls:** None directly. External CDN links for fonts, icons, and Leaflet.
4. **DOM Elements Provided:**
   - **Sidebar (`#sidebar`):** `#language-select` (`en`, `hi`, `ta`, `kn`, `te`), `#toggleSidebar`, `.nav-tab` buttons (`routes-tab`, `sos-tab`, `tracking-tab`, `settings-tab`).
   - **Find Route Tab (`#routes-tab`):** `#source-input`, `#btn-locate-source`, `#source-suggestions`, `#dest-input`, `#btn-pick-dest`, `#dest-suggestions`, `#btn-find-routes`, `#btn-clear-routes`, `#results-section`, `#route-cards-list`, `#safety-analysis-details`, `#analysis-safety-level`, `#factor-lighting`/`#bar-lighting`, `#factor-crowd`/`#bar-crowd`, `#factor-police`/`#bar-police`, `#factor-transit`/`#bar-transit`, `#factor-traffic`/`#bar-traffic`, `#btn-start-journey`.
   - **SOS Center Tab (`#sos-tab`):** `#btn-sos-trigger`, `#sos-hold-ring`, `#sos-contacts-list-preview`, emergency `tel:` links (`100`, `181`, `108`, `101`), `#sos-history-log`.
   - **Live Track Tab (`#tracking-tab`):** `#tracking-inactive`, `#tracking-active`, `#track-safety-status`, `#track-distance`, `#track-eta`, `#track-progress`, `#btn-share-link`, `#btn-end-journey`, `#alert-feed-list`.
   - **Settings Tab (`#settings-tab`):** `#add-contact-form` (`#contact-name`, `#contact-phone` with pattern `[6-9][0-9]{9}`), `#settings-contacts-list`, `#toggle-google-tiles`, `#toggle-heatmap`, `#toggle-lighting`, `#toggle-police`.
   - **Map & Overlays:** `#map`, `#btn-recenter-map`, `#btn-quick-sos`, `#toast-banner` (`#toast-message`), `#sos-overlay` (`#sos-countdown-timer`, `#btn-cancel-sos`), `#sos-active-overlay` (`#sos-active-coords`, `#sos-active-notified-list`, `#btn-mute-siren`, `#btn-stop-sos`).
5. **State Read/Written:** None directly.

---

### 1.2 `frontend/src/main.js` (904 lines)
1. **Purpose:** Main ES module entry point that initializes DOM references, wires all UI event listeners, orchestrates geocoding, routing, live tracking, spectator mode, SOS workflows, and i18n updates.
2. **Exports:** None (top-level `DOMContentLoaded` orchestration and module-scoped helpers).
   - **Key Internal Functions:**
     - `initializeDOM()` — caches DOM element references into module-scoped variables.
     - `setupEventHandlers()` — binds tab switching, sidebar collapse, debounced geocoding (`400ms`), outside-click suggestion closing, geolocation (`#btn-locate-source`), map picking (`#btn-pick-dest`), route calculation (`#btn-find-routes`), map reset (`#btn-clear-routes`), recenter (`#btn-recenter-map`), SOS triggers/mute/stop, contact form validation (`^[6-9]\d{9}$`), journey start/end/share, and layer/tile toggles.
     - `fetchGeocoding(query, target)` / `reverseGeocode(latlng, target)` / `selectLocation(coords, address, target)` — handles autocomplete suggestions (deduplicated, max 8 items), recent searches (max 5 items shown on focus when `< 2` chars), and reverse geocoding.
     - `handleMapClick(latlng)` / `handleMarkerDragged(type, latlng)` — sets source/dest coordinates on map click or marker drag and triggers reverse geocoding.
     - `calculateAndDisplayRoutes()` / `renderRouteCards(routes)` / `selectRoute(routeId)` — calls `RouteController`, renders route cards and safety breakdown.
     - `displaySafetyBreakdown(route)` / `getScoreColor(score)` — updates `#safety-analysis-details` pill and 5 factor bars/labels.
     - `resetRoutingState()` — clears markers, routes, inputs, and hides results.
     - `checkUrlParameters()` — checks `?tripId=...&routeId=...` for spectator tracking mode.
     - `checkActiveJourneyToResume()` / `initiateJourneyTracking()` / `startJourney(route, safetyData, resumeIndex)` / `endJourneyTracking()` / `addAlertToFeed(msg, type)` — manages live journey simulation and `localStorage` resume.
     - `shareLiveJourneyLink()` — calls `ShareService.shareJourney` and copies URL via `navigator.clipboard.writeText` (with `document.execCommand('copy')` fallback).
     - `activateSOSOverlay()` / `deactivateSOSCountdown()` / `triggerActiveSOS()` / `stopSOSMode()` — manages 3-second SOS countdown, siren, coordinate display, simulated SMS list, and SOS logging.
     - `renderContactsList()` / `renderSOSHistoryList()` — delegates to `ContactComponent` and `HistoryComponent`.
3. **API Calls Made:** Indirectly via services:
   - `GeocodingService.search` / `GeocodingService.reverse`
   - `RouteController.findRoutes` -> `RoutingService.getRoutes`, `RoutingService.getSafetyZones`
   - `ShareService.shareJourney` / `ShareService.getSharedJourney`
4. **DOM Elements Manipulated:** Caches and updates nearly all interactive elements in `index.html` (inputs, suggestions, `#results-section`, `#safety-analysis-details`, `#analysis-safety-level`, `#factor-*`, `#bar-*`, `#sidebar`, `.nav-tab`, `.tab-pane`, `#tracking-inactive`, `#tracking-active`, `#track-progress`, `#track-eta`, `#track-distance`, `#track-safety-status`, `#alert-feed-list`, `#sos-overlay`, `#sos-active-overlay`, `#sos-countdown-timer`, `#sos-active-coords`, `#sos-active-notified-list`, `#btn-mute-siren`, `#btn-find-routes`, `#btn-clear-routes`, `.search-section`).
5. **State Read/Written:**
   - Reads/Writes `MapState` (`sourceCoords`, `sourceAddress`, `destCoords`, `destAddress`, `mapPickTarget`, `currentLocation`).
   - Reads/Writes `RouteState` (`routes`, `selectedRouteId`, `activeSafetyData`).
   - Reads/Writes `localStorage` (`safepath_active_journey` in `checkActiveJourneyToResume`).

---

### 1.3 `frontend/src/state/State.js` (53 lines)
1. **Purpose:** Centralizes mutable client-side singleton state objects across application UI, map, routing, journey tracking, and SOS subsystems.
2. **Exports:**
   - `AppState`: `{ currentLanguage: 'en', isSidebarCollapsed: false, activeTab: 'routes-tab' }`
   - `MapState`: `{ mapInstance: null, tileLayer: null, sourceCoords: null, sourceAddress: "", destCoords: null, destAddress: "", mapPickTarget: null, currentLocation: [16.5062, 80.6480], activeTileStyle: 'dark', layers: { heatmap: true, lighting: true, police: true }, policeLayer: null, lightingLayer: null, crowdLayer: null, highRiskLayer: null, routeLayer: null, sourceMarker: null, destMarker: null }`
   - `RouteState`: `{ routes: [], selectedRouteId: null, activeSafetyData: null }`
   - `JourneyState`: `{ activeJourneyRoute: null, currentCoordsIndex: 0, trackingInterval: null, simulatedUserMarker: null }`
   - `SOSState`: `{ isSirenMuted: false, countdownInterval: null, audioCtx: null, oscillator: null, gainNode: null, sirenInterval: null }`
3. **API Calls:** None.
4. **DOM Elements Manipulated:** None.
5. **State Read/Written:** Defines the shared state objects themselves.

---

### 1.4 `frontend/src/config/constants.js` (8 lines)
1. **Purpose:** Stores static default map center coordinates (Vijayawada) and default emergency contacts.
2. **Exports:**
   - `DEFAULT_CENTER`: `[16.5062, 80.6480]`
   - `DEFAULT_CONTACTS`: Array of 4 objects (`Mom: 9876543210`, `Local Security Office: 6123456789`, `National Emergency / ERSS: 100`, `Women Helpline: 181`).
3. **API Calls:** None.
4. **DOM Elements Manipulated:** None.
5. **State Read/Written:** None.

---

### 1.5 `frontend/src/map/MapManager.js` (59 lines)
1. **Purpose:** Initializes and controls the Leaflet map instance, tile base layers, zoom controls, and Leaflet layer groups.
2. **Exports:**
   - `MapManager.init(onClickCallback)`: Initializes `L.map('map', { zoomControl: false })` centered on `DEFAULT_CENTER` at zoom `14`, adds OpenStreetMap tiles (`maxZoom: 19`), adds bottom-right zoom control, creates 5 `L.layerGroup()` instances (`policeLayer`, `lightingLayer`, `crowdLayer`, `highRiskLayer`, `routeLayer`), and registers map `click` handler invoking `onClickCallback(e.latlng)`. Returns `MapState.mapInstance`.
   - `MapManager.recenter(coords = DEFAULT_CENTER, zoom = 14)`: Calls `MapState.mapInstance.setView(coords, zoom)`.
   - `MapManager.setTileStyle(styleName)`: Switches `MapState.tileLayer` URL between Google Maps (`https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}`) when `styleName === 'google'` and OpenStreetMap (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) otherwise.
3. **API Calls:** External map tile requests (OpenStreetMap or Google `mt1.google.com`).
4. **DOM Elements Manipulated:** `#map` (via `L.map('map')`).
5. **State Read/Written:** Reads/Writes `MapState.mapInstance`, `MapState.tileLayer`, `MapState.activeTileStyle`, `MapState.policeLayer`, `MapState.lightingLayer`, `MapState.crowdLayer`, `MapState.highRiskLayer`, `MapState.routeLayer`.

---

### 1.6 `frontend/src/map/MarkerManager.js` (85 lines)
1. **Purpose:** Manages draggable source and destination Leaflet markers and their popups on the map.
2. **Exports:**
   - `MarkerManager.registerMarkerMovedCallback(cb)`: Stores `markerMoveCallback` invoked on `dragend`.
   - `MarkerManager.setSource(latlng, label = 'Start Point')`: Removes existing `sourceMarker`, creates draggable `L.marker` with `L.divIcon` (`--color-primary`, `fa-location-dot`), binds popup, attaches `dragend` listener calling `markerMoveCallback('source', newLatLng)`. Returns `MapState.sourceMarker`.
   - `MarkerManager.setDestination(latlng, label = 'Destination')`: Removes existing `destMarker`, creates draggable `L.marker` with `L.divIcon` (`--color-danger`, `fa-flag-checkered`), binds popup, attaches `dragend` listener calling `markerMoveCallback('dest', newLatLng)`. Returns `MapState.destMarker`.
   - `MarkerManager.updatePopup(type, label)`: Updates popup content for `'source'` or `'dest'` marker.
   - `MarkerManager.clearSearchMarkers()`: Removes `sourceMarker` and `destMarker` from `MapState.mapInstance` and resets them to `null`.
3. **API Calls:** None.
4. **DOM Elements Manipulated:** Leaflet map marker DOM elements inside `#map`.
5. **State Read/Written:** Reads `MapState.mapInstance`; reads/writes `MapState.sourceMarker`, `MapState.destMarker`.

---

### 1.7 `frontend/src/map/LayerManager.js` (105 lines)
1. **Purpose:** Toggles map safety overlay layers and populates police, lighting, transit, crowd density, and high-risk zone markers/circles from safety data.
2. **Exports:**
   - `LayerManager.toggleLayer(layerName, visible)`: Updates `MapState.layers[layerName] = visible` and adds/removes `crowdLayer` (`'heatmap'`), `lightingLayer` (`'lighting'`), or `policeLayer` (`'police'`) on `MapState.mapInstance`.
   - `LayerManager.populateSafetyLayers(safetyData)`: Clears `policeLayer`, `lightingLayer`, `crowdLayer`, `highRiskLayer`. Iterates `police` (blue shield markers -> `policeLayer`), `lighting` (amber lightbulb markers -> `lightingLayer`), `transit` (green bus markers -> `lightingLayer` — bundled under lighting layer), `crowd` (`L.circle` with `radius`, `fillOpacity: 0.12`, color `#eab308` for `'High'`, `#a855f7` for `'Low'`, `#f59e0b` default -> `crowdLayer`), and `risk` (`L.circle` with `#ef4444`, `fillOpacity: 0.25` -> `highRiskLayer`).
3. **API Calls:** None.
4. **DOM Elements Manipulated:** Leaflet marker/SVG overlay elements inside `#map`.
5. **State Read/Written:** Reads/Writes `MapState.layers`; reads `MapState.mapInstance`, `MapState.policeLayer`, `MapState.lightingLayer`, `MapState.crowdLayer`, `MapState.highRiskLayer`.

---

### 1.8 `frontend/src/services/GeocodingService.js` (109 lines)
1. **Purpose:** Provides forward and reverse geocoding via backend Nominatim proxy endpoints with an in-memory TTL cache and `localStorage`-backed recent search history.
2. **Exports:** `GeocodingService` object:
   - `search(query)`: Returns `[]` if `query.trim().length < 2`. Checks `_queryCache` (5-min TTL, max 200 entries with FIFO eviction). Fetches `/api/v1/geocode/search?q=...` with `AbortSignal.timeout(8000)`, returns `body.data || []`.
   - `reverse(lat, lon)`: Checks `_queryCache` keyed by `rev:${lat.toFixed(5)},${lon.toFixed(5)}`. Fetches `/api/v1/geocode/reverse?lat=${lat}&lon=${lon}` with `AbortSignal.timeout(8000)`, returns `body.data || null`.
   - `saveRecentSearch(displayName, lat, lon)`: Prepends unique entry to `localStorage` key `safepath_recent_searches` (max `8` entries).
   - `getRecentSearches()`: Parses and returns array from `localStorage.getItem('safepath_recent_searches')`.
   - `clearRecentSearches()`: Removes `safepath_recent_searches` from `localStorage`.
3. **API Calls Made:**
   - `GET /api/v1/geocode/search?q=<encoded>`
   - `GET /api/v1/geocode/reverse?lat=<lat>&lon=<lon>`
4. **DOM Elements Manipulated:** None.
5. **State Read/Written:** Module-scoped `_queryCache` (`Map`); `localStorage` (`safepath_recent_searches`).

---

### 1.9 `frontend/src/services/RoutingService.js` (27 lines)
1. **Purpose:** Communicates with backend routing and safety-zone endpoints.
2. **Exports:** `RoutingService` object:
   - `getRoutes(source, destination)`: Sends `POST /api/v1/routes` with `{ source, destination }`; returns `body.data || []`.
   - `getSafetyZones(coordinates)`: Sends `POST /api/v1/safety/zones` with `{ coordinates }`; returns `body.data || { police: [], lighting: [], transit: [], crowd: [], risk: [] }`.
3. **API Calls Made:**
   - `POST /api/v1/routes` (JSON body `{ source, destination }`)
   - `POST /api/v1/safety/zones` (JSON body `{ coordinates }`)
4. **DOM Elements Manipulated:** None.
5. **State Read/Written:** None.

---

### 1.10 `frontend/src/services/LocationService.js` (20 lines)
1. **Purpose:** Wraps the browser Geolocation API in a Promise returning `[latitude, longitude]`.
2. **Exports:** `LocationService` object:
   - `getCurrentLocation()`: Returns a Promise resolving to `[pos.coords.latitude, pos.coords.longitude]` via `navigator.geolocation.getCurrentPosition`, or rejecting if unsupported/denied. (Imports `MapState` though unused).
3. **API Calls Made:** Browser `navigator.geolocation.getCurrentPosition`.
4. **DOM Elements Manipulated:** None.
5. **State Read/Written:** None.

---

### 1.11 `frontend/src/services/ShareService.js` (21 lines)
1. **Purpose:** Registers and retrieves shared live journey payloads from the backend.
2. **Exports:** `ShareService` object:
   - `shareJourney(routeId, routes)`: `POST /api/v1/journeys/share` with `{ routeId, routes }`; returns `body.data`.
   - `getSharedJourney(id)`: `GET /api/v1/journeys/${id}`; returns `body.data`.
3. **API Calls Made:**
   - `POST /api/v1/journeys/share`
   - `GET /api/v1/journeys/:id`
4. **DOM Elements Manipulated:** None.
5. **State Read/Written:** None.

---

### 1.12 `frontend/src/routing/RouteController.js` (48 lines)
1. **Purpose:** Coordinates route fetching, safety zone fetching/layer population, default route selection, polyline drawing, and map bounds fitting.
2. **Exports:** `RouteController` object:
   - `findRoutes(source, destination, onRouteSelected)`: Calls `RoutingService.getRoutes(source, destination)`, stores in `RouteState.routes`, fetches `RoutingService.getSafetyZones(routes[0].coordinates)`, stores in `RouteState.activeSafetyData`, calls `LayerManager.populateSafetyLayers(safetyData)`, sets `RouteState.selectedRouteId = routes[0].id`, draws polylines via `RouteRenderer.drawRoutes`, fits map bounds with `padding: [50, 50]`, returns `routes`.
   - `selectRoute(routeId, onRouteSelected)`: Updates `RouteState.selectedRouteId = routeId`, redraws routes via `RouteRenderer.drawRoutes`, returns matching route object.
   - `reset()`: Clears `RouteState.routes`, `selectedRouteId`, `activeSafetyData`, and calls `RouteRenderer.clearRoutes()`.
3. **API Calls Made:** Indirectly via `RoutingService`.
4. **DOM Elements Manipulated:** Indirectly via `LayerManager` and `RouteRenderer`.
5. **State Read/Written:** Reads/Writes `RouteState.routes`, `RouteState.selectedRouteId`, `RouteState.activeSafetyData`; reads `MapState.mapInstance`.

---

### 1.13 `frontend/src/routing/RouteRenderer.js` (39 lines)
1. **Purpose:** Renders route alternatives as clickable Leaflet polylines on `MapState.routeLayer`.
2. **Exports:** `RouteRenderer` object:
   - `drawRoutes(routes, selectedRouteId, onRouteSelectCallback)`: Clears `MapState.routeLayer`. For each route, draws `L.polyline(route.coordinates, { color: isSelected ? route.color : "#64748b", weight: isSelected ? 6 : 4, opacity: isSelected ? 0.9 : 0.45, lineJoin: 'round' })`, binds click handler to `onRouteSelectCallback(route.id)`, and calls `polyline.bringToFront()` for the selected route.
   - `clearRoutes()`: Calls `MapState.routeLayer.clearLayers()`.
3. **API Calls:** None.
4. **DOM Elements Manipulated:** Leaflet SVG/Canvas polyline layers inside `#map`.
5. **State Read/Written:** Reads `MapState.routeLayer`.

---

### 1.14 `frontend/src/tracking/JourneyController.js` (183 lines)
1. **Purpose:** Simulates live pedestrian movement along a route, persists progress to `localStorage`, computes remaining distance/ETA, and triggers proximity milestone alerts.
2. **Exports:**
   - `formatDuration(durationSecs)`: Named export; formats seconds as `${durationMins} min` or `${hrs} hr ${mins} min`.
   - `JourneyController` object:
     - `start(route, safetyData, onProgress, onAlert, onFinished, resumeIndex = 0)`: Interpolates `route.coordinates` into ~25 steps, places a pulsing blue walking marker (`JourneyState.simulatedUserMarker`), saves `safepath_active_journey` to `localStorage`, and runs `setInterval` every `Math.round(300000 / coordinates.length)` ms (total 300s = 5 min simulation). Each tick advances `currentCoordsIndex`, moves marker, recenters map every 3 ticks, updates `localStorage`, computes `progressPct`, `remDurationFormatted`, `remDistFormatted` (via Haversine `getDistance`), invokes `onProgress`, and calls `checkProximityMilestones`.
     - `stop()`: Clears `trackingInterval`, removes `simulatedUserMarker`, resets `JourneyState`, removes `safepath_active_journey` from `localStorage`.
     - `checkProximityMilestones(coords, safetyData, onAlert)`: Fires alerts when within `100m` of police stations (`60s` cooldown), `80m` of well-lit points (`40s` cooldown), or `80m` of transit hubs (`45s` cooldown).
3. **API Calls:** None.
4. **DOM Elements Manipulated:** Leaflet user marker inside `#map`.
5. **State Read/Written:** Reads/Writes `JourneyState` (`activeJourneyRoute`, `currentCoordsIndex`, `trackingInterval`, `simulatedUserMarker`); reads `MapState.mapInstance`; reads/writes `localStorage` (`safepath_active_journey`).

---

### 1.15 `frontend/src/sos/SOSController.js` (182 lines)
1. **Purpose:** Manages emergency contacts, SOS countdown timers, Web Audio API emergency siren synthesis, and local SOS alert history logging.
2. **Exports:**
   - `SOSState` (re-exported from `State.js`).
   - `SOSController` object:
     - `initContacts()`: Initializes `localStorage` key `safepath_contacts` with `DEFAULT_CONTACTS` if missing or missing `"Mom"`, and normalizes legacy phone formats (`112`/`+91100` -> `100`, `1091`/`+91181` -> `181`).
     - `getContacts()` / `addContact(name, phone)` / `removeContact(index)`: CRUD on `localStorage` (`safepath_contacts`).
     - `startCountdown(duration, onTick, onComplete)` / `cancelCountdown()`: Runs 1-second `setInterval`, plays 440Hz beep (`playCountdownBeep`) each second, invokes `onTick(timeLeft)` and `onComplete()` at `<= 0`.
     - `startEmergencySiren()` / `stopEmergencySiren()` / `toggleSirenMute()`: Synthesizes an oscillating sawtooth siren (alternating `650Hz` and `1050Hz` every `400ms`) using `AudioContext`, `OscillatorNode`, and `GainNode` (gain `0.5`).
     - `logSOSAlert(coords, address = "Benz Circle, Vijayawada")` / `getSOSLogs()`: Prepends `{ id, timestamp, coords, address }` to `localStorage` key `safepath_sos_logs` (capped at 10 entries).
     - `playCountdownBeep(frequency, duration)`: Plays short tone using temporary `AudioContext`.
3. **API Calls:** None (all SOS notifications/logging are local/simulated).
4. **DOM Elements Manipulated:** None.
5. **State Read/Written:** Reads/Writes `SOSState` (`isSirenMuted`, `countdownInterval`, `audioCtx`, `oscillator`, `gainNode`, `sirenInterval`); reads/writes `localStorage` (`safepath_contacts`, `safepath_sos_logs`).

---

### 1.16 `frontend/src/components/ToastComponent.js` (14 lines)
1. **Purpose:** Displays temporary floating toast notifications at the top of the map viewport.
2. **Exports:**
   - `ToastComponent.show(message, duration = 3000)`: Sets `#toast-message.innerText = message`, adds `.show` class to `#toast-banner`, and removes `.show` after `duration` ms.
3. **API Calls:** None.
4. **DOM Elements Manipulated:** `#toast-banner`, `#toast-message`.
5. **State Read/Written:** None.

---

### 1.17 `frontend/src/components/RouteCardComponent.js` (44 lines)
1. **Purpose:** Renders selectable route summary cards with walking/driving durations, distance, and color-coded safety score badges.
2. **Exports:**
   - `RouteCardComponent.render(routes, selectedRouteId, onCardClick)`: Clears `#route-cards-list` and renders one `.route-card` per route with `.selected` class if `route.id === selectedRouteId`, walking duration, vehicle duration (`route.duration / 5.5`), distance in km, and `.route-score-badge` (`badge-safe` / `badge-caution` / `badge-danger`). Attaches click handler calling `onCardClick(route.id)`.
3. **API Calls:** None.
4. **DOM Elements Manipulated:** `#route-cards-list`.
5. **State Read/Written:** None (purely prop-driven).

---

### 1.18 `frontend/src/components/ContactComponent.js` (49 lines)
1. **Purpose:** Renders emergency contacts in both the Settings management list (with delete buttons) and the SOS Center compact badge preview.
2. **Exports:**
   - `ContactComponent.render(contacts, onDeleteContactClick)`: Updates `#settings-contacts-list` (with `.contact-card` items and `.btn-remove-contact` click listeners) and `#sos-contacts-list-preview` (with `.compact-contact-badge` spans).
3. **API Calls:** None.
4. **DOM Elements Manipulated:** `#settings-contacts-list`, `#sos-contacts-list-preview`.
5. **State Read/Written:** None.

---

### 1.19 `frontend/src/components/HistoryComponent.js` (27 lines)
1. **Purpose:** Renders the local SOS trigger history log inside the SOS Center tab.
2. **Exports:**
   - `HistoryComponent.render(logs)`: Clears `#sos-history-log`; displays empty state if `logs.length === 0`, otherwise renders `.history-item` rows showing `"SOS Signal Sent"`, `log.address`, and formatted `log.timestamp`.
3. **API Calls:** None.
4. **DOM Elements Manipulated:** `#sos-history-log`.
5. **State Read/Written:** None.

---

### 1.20 `frontend/src/i18n/i18n.js` (535 lines)
1. **Purpose:** Provides multi-language translation dictionaries (`en`, `hi`, `ta`, `kn`, `te`) and DOM translation helpers.
2. **Exports:**
   - `translations`: Object with 5 language keys (`en`, `hi`, `ta`, `kn`, `te`).
   - `getTranslation(key, lang = AppState.currentLanguage)`: Returns translated string or falls back to `translations['en'][key] || key`.
   - `setLanguage(lang)`: Updates `AppState.currentLanguage = lang` if valid; returns boolean.
   - `getCurrentLanguage()`: Returns `AppState.currentLanguage`.
   - `translatePage(lang = AppState.currentLanguage)`: Queries all `[data-i18n]` elements; updates `placeholder` on text/tel inputs, or updates text while preserving child `<i>` icons.
3. **API Calls:** None.
4. **DOM Elements Manipulated:** All elements matching `[data-i18n]`.
5. **State Read/Written:** Reads/Writes `AppState.currentLanguage`.

---

### 1.21 `frontend/src/chat/ChatWidget.js` (360 lines)
1. **Purpose:** Mounts and controls a self-contained 3-level hierarchical FAQ chatbot and customer support ticket form floating widget.
2. **Exports:**
   - `mount()`: Calls `injectHTML()`, `cacheRefs()`, `bindEvents()` to attach `#sp-chat-root` (FAB `#sp-chat-fab` + dialog `#sp-chat-window`) to `document.body`.
   - Internal navigation views: `'menu'` (Level 1 categories from `FAQ_CATEGORIES`), `'subquestions'` (Level 2 questions), `'answer'` (Level 3 chat history bubbles with `formatAnswer` markdown-lite formatting), and `'support'` (form `#sp-support-form` calling `submitSupportRequest`).
3. **API Calls Made:** Indirectly via `submitSupportRequest` (`POST /api/v1/support`).
4. **DOM Elements Manipulated:** Appends `#sp-chat-root` to `document.body`; manages `#sp-chat-window`, `#sp-chat-messages`, `#sp-nav-area`, `#sp-header-subtitle`, `#sp-back-btn`, `#sp-menu-btn`, `#sp-support-form`.
5. **State Read/Written:** Module-scoped state: `currentView`, `currentCategory`, `currentQuestion`, `isOpen`, `chatHistory`.

---

### 1.22 `frontend/src/chat/faqData.js` (176 lines)
1. **Purpose:** Defines the static 5-category, 25-question FAQ knowledge base rendered by `ChatWidget.js`.
2. **Exports:**
   - `FAQ_CATEGORIES`: Array of 5 category objects (`how-safepath-works`, `safety-scores`, `navigation`, `emergency-sos`, `journey-sharing`), each with `id`, `title`, `icon`, and 5 `questions` (`id`, `q`, `a`).
   - *Note:* Some FAQ copy contains minor drift vs. actual implementation (e.g., mentions "5-second countdown" and "three languages" whereas `main.js` uses a `3`-second countdown and `i18n.js` supports 5 languages).
3. **API Calls:** None.
4. **DOM Elements Manipulated:** None.
5. **State Read/Written:** None.

---

### 1.23 `frontend/src/chat/ChatController.js` (57 lines)
1. **Purpose:** Validates customer support form inputs and submits support tickets to the backend API.
2. **Exports:**
   - `submitSupportRequest({ name, email, subject, description })`: Validates non-empty fields and email regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, then sends `POST /api/v1/support`. Returns `{ ok: true, ticketId, message }` or `{ ok: false, message }`.
3. **API Calls Made:**
   - `POST /api/v1/support` (JSON body `{ name, email, subject, description }`)
4. **DOM Elements Manipulated:** None.
5. **State Read/Written:** None.

---

### 1.24 `frontend/src/styles/style.css` (1380 lines) & `frontend/src/styles/chat.css` (532 lines)
1. **Purpose:**
   - `style.css`: Defines the dark glassmorphic theme (`--bg-darker: #0b0e17`, `--bg-dark: #121826`, `--color-primary: #6366f1`, `--color-safe: #10b981`, `--color-caution: #f59e0b`, `--color-danger: #ef4444`), layout, sidebar/tabs, route cards, safety breakdown bars, SOS overlays, Leaflet dark overrides, keyframe animations, and mobile bottom-sheet responsive rules (`@media (max-width: 768px)`).
   - `chat.css`: Defines all `sp-`-prefixed styles for the floating FAQ chat widget, FAB (`bottom: 160px; right: 20px`), chat window (`bottom: 230px; right: 20px`), message bubbles, navigation buttons, support form, and mobile breakpoint (`@media (max-width: 480px)`).
2. **Exports / API Calls / DOM / State:** Stylesheets only.

---

## 2. Execution Trace: User Action to Final UI Render

### 2.1 Route Search & Display Flow
1. **Input:** User types in `#source-input` or `#dest-input` -> `main.js` debounces `400ms` -> `fetchGeocoding()` -> `GeocodingService.search()` -> `GET /api/v1/geocode/search?q=...` -> renders `.suggestion-item` list in `#source-suggestions` / `#dest-suggestions`. Clicking an item calls `selectLocation()` -> updates `MapState`, places draggable marker via `MarkerManager`, saves to `localStorage`.
2. **Calculation:** User clicks `#btn-find-routes` -> `calculateAndDisplayRoutes()` in `main.js`:
   - Disables `#btn-find-routes`, shows spinner.
   - Calls `RouteController.findRoutes(MapState.sourceCoords, MapState.destCoords, selectRoute)`.
   - `RouteController` calls `RoutingService.getRoutes()` (`POST /api/v1/routes`) -> stores `RouteState.routes`.
   - `RouteController` calls `RoutingService.getSafetyZones(routes[0].coordinates)` (`POST /api/v1/safety/zones`) -> stores `RouteState.activeSafetyData` -> populates map markers/circles via `LayerManager.populateSafetyLayers()`.
   - `RouteController` sets `RouteState.selectedRouteId = routes[0].id`, draws polylines via `RouteRenderer.drawRoutes()`, and fits map bounds.
   - Back in `main.js`: calls `displaySafetyBreakdown(routes[0])`, `renderRouteCards(routes)`, sets `#results-section.style.display = 'block'`, and shows toast.

---

## 3. Deep Trace: Route Card Rendering ("Safest Route 79%")

- **Which function renders the card?**
  `RouteCardComponent.render(routes, selectedRouteId, onCardClick)` in `frontend/src/components/RouteCardComponent.js` (called by `renderRouteCards(routes)` in `frontend/src/main.js` at line 543).
- **What data does it receive?**
  - `routes`: Array of route objects returned from `POST /api/v1/routes` (stored in `RouteState.routes`). Each route object contains:
    - `id` (string/number)
    - `name` (string, e.g., `"Safest Route"`)
    - `distance` (number in meters)
    - `duration` (number in seconds)
    - `safetyScore` (number `0–100`, e.g., `79`)
    - `color` (string hex color used by `RouteRenderer`)
    - `coordinates` (array of `[lat, lng]` pairs)
    - `breakdown` (object with `lighting`, `crowd`, `police`, `transit`, `traffic`)
  - `selectedRouteId`: `RouteState.selectedRouteId` (defaults to `routes[0].id`).
  - `onCardClick`: `selectRoute` callback from `main.js`.
- **Where does the `79` number come from?**
  It comes directly from `route.safetyScore` computed by the backend `POST /api/v1/routes` response and interpolated on line 31 of `RouteCardComponent.js`: `${route.safetyScore}%`. The route title `"Safest Route"` comes from `${route.name}` on line 23.
- **How is the progress bar width set?**
  *Important distinction:* The **Route Card** (`.route-card`) itself does **not** contain a progress bar — it displays a circular badge (`.route-score-badge`, `48px x 48px`, `border-radius: 50%`) showing `${route.safetyScore}%`.
  The **progress bars** (`.progress-bar`) are in the **Safety Score Breakdown** panel (`#safety-analysis-details`) rendered by `displaySafetyBreakdown(route)` in `main.js` (lines 582–585), where each factor's bar width is set directly to its numeric score percentage: `bar.style.width = `${score}%``.
- **How is the colour determined?**
  1. **Route Card Score Badge (`RouteCardComponent.js` lines 15–17):**
     - `route.safetyScore < 50` -> class `badge-danger` (`--color-danger`: `#ef4444`, red)
     - `50 <= route.safetyScore < 80` (e.g., `79%`) -> class `badge-caution` (`--color-caution`: `#f59e0b`, amber)
     - `route.safetyScore >= 80` -> class `badge-safe` (`--color-safe`: `#10b981`, emerald green)
  2. **Map Polyline (`RouteRenderer.js` line 13):**
     - Selected route uses `route.color` (from backend) with `weight: 6, opacity: 0.9`.
     - Unselected routes use `#64748b` (slate gray) with `weight: 4, opacity: 0.45`.
  3. **Safety Breakdown Overall Pill (`main.js` lines 564–573):**
     - `route.safetyScore < 50` -> `safety-pill-danger` (`--color-danger`)
     - `50 <= route.safetyScore < 80` (e.g., `79%`) -> `safety-pill-caution` (`--color-caution`)
     - `route.safetyScore >= 80` -> `safety-pill-safe` (`--color-safe`)
  4. **Safety Breakdown Factor Progress Bars (`main.js` lines 595–599, `getScoreColor(score)`):**
     - `score > 75` -> `var(--color-safe)` (`#10b981`)
     - `45 < score <= 75` -> `var(--color-caution)` (`#f59e0b`)
     - `score <= 45` -> `var(--color-danger)` (`#ef4444`)

---

## 4. Deep Trace: Safety Breakdown Thresholds & Labels

Rendered by `displaySafetyBreakdown(route)` in `frontend/src/main.js` (lines 554–593) using the helper `setFactor(id, barId, score, highKey, midKey, lowKey)`:

- **Threshold Logic (lines 581):**
  - `score > 75` -> `getTranslation(highKey, lang)`
  - `50 < score <= 75` -> `getTranslation(midKey, lang)`
  - `score <= 50` -> `getTranslation(lowKey, lang)`
- **Bar Color Logic (`getScoreColor`, lines 595–599):**
  - `score > 75` -> `--color-safe` (`#10b981`)
  - `45 < score <= 75` -> `--color-caution` (`#f59e0b`)
  - `score <= 45` -> `--color-danger` (`#ef4444`)

| Factor | `route.breakdown` Field | DOM Label / Bar IDs | `score > 75` (High Key & EN Text) | `50 < score <= 75` (Mid Key & EN Text) | `score <= 50` (Low Key & EN Text) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Street Lighting** | `breakdown.lighting` | `#factor-lighting` / `#bar-lighting` | `excellent` -> `"Excellent"` | `standard` -> `"Standard"` | `dark-corner` -> `"Dark Corner"` |
| **Crowd Density** | `breakdown.crowd` | `#factor-crowd` / `#bar-crowd` | `populated` -> `"Highly Populated"` | `optimal-crowd` -> `"Optimal Traffic"` | `isolated` -> `"Isolated/Quiet"` |
| **Police Presence** | `breakdown.police` | `#factor-police` / `#bar-police` | `active-patrol` -> `"Active Patrol Precinct"` | `nearby-station` -> `"Nearby Station"` | `unpatrolled` -> `"Unpatrolled Area"` |
| **Public Transit** | `breakdown.transit` | `#factor-transit` / `#bar-transit` | `adjacent` -> `"Adjacent Access"` | `short-walk` -> `"Short Walk"` | `limited` -> `"Limited Access"` |
| **Traffic Conditions** | `breakdown.traffic` | `#factor-traffic` / `#bar-traffic` | `bustling` -> `"Bustling Cars"` | `moderate` -> `"Moderate Cars"` | `no-vehicles` -> `"No Vehicles"` |

*(Note: `index.html` contains static placeholder text like `"High"`, `"Optimal"`, `"Active Patrols"`, `"Accessible"`, `"Moderate"` which are overwritten dynamically by `displaySafetyBreakdown()` as soon as a route is calculated or selected.)*

# SafePath (`SF`) — Deep Technical Architecture & Project Structure

> **Scope & Methodology**: Exhaustive inventory and static analysis of every source, configuration, documentation, and legacy file in `C:\Users\rites\Desktop\SF`. Every claim below is directly verified from the files read.

---

## 1. Complete Directory Tree

> **Note**: Excludes `node_modules/` and `.git/` directories. Also notes both the active `frontend/` + `backend/` production architecture and the legacy root-level prototype (`index.html`, `css/`, `js/`) still served as fallback/legacy static assets by `backend/src/server.js`.

```text
C:\Users\rites\Desktop\SF\
├── .gitignore
├── index.html                                  # Legacy standalone prototype HTML entry (loads js/app.js)
├── package.json                                # Root workspace runner (safepath-navigator)
├── README.md                                   # Project overview & quick start
├── css/
│   └── style.css                               # Legacy root stylesheet (1380 lines, identical to frontend/src/styles/style.css)
├── js/                                         # Legacy monolithic ES6 prototype modules
│   ├── app.js                                  # Legacy main orchestrator (971 lines)
│   ├── i18n.js                                 # Legacy i18n module (542 lines)
│   ├── map.js                                  # Legacy Leaflet map & layer manager (267 lines)
│   ├── mockData.js                             # Legacy AP cities safety database & dynamic generator (365 lines)
│   ├── routing.js                              # Legacy OSRM direct client + safety scorer (445 lines)
│   ├── sharing.js                              # Legacy journey simulator & tracking link generator (199 lines)
│   └── sos.js                                  # Legacy SOS countdown, Web Audio siren & localStorage logs (215 lines)
├── docs/                                       # Architecture & API documentation
│   ├── api.md                                  # REST API v1 specification
│   ├── architecture.md                         # High-level architectural design
│   ├── backend.md                              # Backend layout & future scale-out notes
│   ├── deployment.md                           # Installation, dev & production deployment manual
│   ├── frontend.md                             # Frontend modular layout
│   ├── routing-flow.md                         # Safety scoring weights & routing calculation flow
│   └── tech-stack.md                           # Technology stack selection matrix
├── backend/                                    # Node.js + Express REST API & static host
│   ├── .env.example                            # Backend environment variable template
│   ├── package.json                            # Backend manifest (safepath-backend)
│   └── src/
│       ├── server.js                           # Express app entry point, middleware, static serving, SPA fallback
│       ├── config/
│       │   └── config.js                       # Loads dotenv & exports typed config object
│       ├── controllers/
│       │   ├── geocodeController.js            # Request/response handlers for /geocode/search & /geocode/reverse
│       │   ├── routingController.js            # Request/response handler for POST /routes
│       │   ├── safetyController.js             # Request/response handler for POST /safety/zones
│       │   └── sharingController.js            # Request/response handlers for POST /journeys/share & GET /journeys/:id
│       ├── middleware/
│       │   ├── errorHandler.js                 # Global Express error-handling middleware
│       │   └── validator.js                    # Query & body parameter validation middleware factories
│       ├── routes/
│       │   └── api.js                          # Express Router mounted at /api/v1 (includes /health & /support)
│       ├── services/
│       │   ├── cacheService.js                 # In-memory TTL cache (max 1000 entries)
│       │   ├── geocodeService.js               # Nominatim search & reverse geocode proxy with caching & timeouts
│       │   ├── routingService.js               # OSRM walking route proxy, simulated alternative & offline fallback
│       │   ├── safetyService.js                # AP cities safety database, dynamic zone generator & 0–100 scorer
│       │   └── sharingService.js               # In-memory Map store for shared spectator journeys
│       └── utils/
│           └── logger.js                       # Timestamped console logger (info, error, warn)
└── frontend/                                   # Vite + ES6 modular client application
    ├── index.html                              # Main SPA HTML shell (loads /src/main.js)
    ├── package.json                            # Frontend manifest (safepath-frontend)
    ├── vite.config.js                          # Vite dev server & /api/v1 proxy config
    ├── public/
    │   └── favicon.svg                         # SVG favicon ("S" badge)
    └── src/
        ├── main.js                             # Frontend orchestration entry point (904 lines)
        ├── chat/
        │   ├── ChatController.js               # Customer support form validation & POST /api/v1/support
        │   ├── ChatWidget.js                   # Hierarchical 3-level FAQ chatbot widget & support form UI
        │   └── faqData.js                      # Static 5-category FAQ knowledge base
        ├── components/
        │   ├── ContactComponent.js             # Renders emergency contacts in Settings & SOS Center
        │   ├── HistoryComponent.js             # Renders SOS trigger history log in SOS Center
        │   ├── RouteCardComponent.js           # Renders selectable route cards with safety badges
        │   └── ToastComponent.js               # Displays auto-hiding toast notification banner
        ├── config/
        │   └── constants.js                    # Default map center (Vijayawada) & default emergency contacts
        ├── i18n/
        │   └── i18n.js                         # 5-language (en, hi, ta, kn, te) dictionary & DOM translator
        ├── map/
        │   ├── LayerManager.js                 # Toggles & populates Leaflet safety layers (police, lighting, crowd, risk)
        │   ├── MapManager.js                   # Initializes Leaflet map, tile layers (OSM/Google) & layer groups
        │   └── MarkerManager.js                # Manages draggable source/destination markers & popups
        ├── routing/
        │   ├── RouteController.js              # Orchestrates route fetching, safety zone loading & map rendering
        │   └── RouteRenderer.js                # Draws/clears interactive Leaflet polylines for routes
        ├── services/
        │   ├── GeocodingService.js             # Calls /api/v1/geocode/* with 5-min in-memory cache & localStorage recents
        │   ├── LocationService.js              # Wraps browser navigator.geolocation.getCurrentPosition
        │   ├── RoutingService.js               # Calls POST /api/v1/routes & POST /api/v1/safety/zones
        │   └── ShareService.js                 # Calls POST /api/v1/journeys/share & GET /api/v1/journeys/:id
        ├── sos/
        │   └── SOSController.js                # Emergency contacts CRUD, countdown timer, Web Audio siren & SOS logs
        ├── state/
        │   └── State.js                        # Segregated mutable state objects (AppState, MapState, RouteState, JourneyState, SOSState)
        ├── styles/
        │   ├── chat.css                        # Scoped (.sp-*) styles for FAQ chatbot widget (532 lines)
        │   └── style.css                       # Master dark-theme glassmorphic stylesheet (1380 lines)
        └── tracking/
            └── JourneyController.js            # Live journey interpolation, 5-min step simulation, proximity alerts & formatDuration
```

**Total Active Project Files Read**: 46 files (4 root, 7 legacy `js/`, 1 legacy `css/`, 7 `docs/`, 17 `backend/`, 27 `frontend/` — wait: 4 + 7 + 1 + 7 + 17 + 27 = **63 files** total across the entire repository, excluding `node_modules` and `.git`).

---

## 2. Exhaustive File Inventory (Purpose, Exports, Imports, Dependents)

### 2.1 Root & Configuration Files

| File | Purpose | Exports | Imports | Depended On By |
|---|---|---|---|---|
| `C:\Users\rites\Desktop\SF\package.json` | Root monorepo/workspace script runner (`safepath-navigator`) | N/A (JSON) | N/A | `frontend/package.json` (`"safepath-navigator": "file:.."`) |
| `C:\Users\rites\Desktop\SF\.gitignore` | Excludes `node_modules/`, `dist/`, `build/`, `.env*`, IDE & OS files | N/A | N/A | Git |
| `C:\Users\rites\Desktop\SF\README.md` | High-level project overview, features, structure, quick start | N/A | N/A | Developers |
| `C:\Users\rites\Desktop\SF\index.html` | Legacy root HTML UI loading `css/style.css` and `js/app.js` | N/A | `css/style.css`, `js/app.js`, Leaflet CDN, FontAwesome CDN, Google Fonts | Legacy prototype mode |

### 2.2 Backend Files (`C:\Users\rites\Desktop\SF\backend\`)

| File | Purpose | Exports | Imports | Depended On By |
|---|---|---|---|---|
| `backend/package.json` | Backend package manifest (`safepath-backend`, ESM) | N/A | N/A | Root `package.json`, Node.js |
| `backend/.env.example` | Template for `PORT`, `NODE_ENV`, `CLIENT_URL`, `CORS_ORIGIN`, `OSRM_BASE_URL`, `NOMINATIM_BASE_URL` | N/A | N/A | Local `.env` setup |
| `backend/src/server.js` | Express entry point: CORS, JSON/URL-encoded parsers, `morgan`, static serving (`frontend/dist` or `frontend/`), `/css` & `/js` legacy mounts, `/api/v1` mount, `/health` redirect, `/spectator` & `*` SPA fallback, `errorHandler`, `app.listen` | None (side-effect entry point) | `express`, `cors`, `morgan`, `path`, `fs`, `url`, `./config/config.js`, `./utils/logger.js`, `./routes/api.js`, `./middleware/errorHandler.js` | `package.json` (`start`), `backend/package.json` (`start`, `dev`) |
| `backend/src/config/config.js` | Calls `dotenv.config()` and exposes runtime configuration | `config` (`port`, `env`, `clientUrl`, `osrmBaseUrl`, `nominatimBaseUrl`) | `dotenv` | `server.js`, `geocodeService.js`, `routingService.js` |
| `backend/src/utils/logger.js` | Timestamped console logging utility | `logger` (`info`, `error`, `warn`) | None | `server.js`, `errorHandler.js`, `cacheService.js`, `geocodeService.js`, `routingService.js`, `safetyService.js`, `sharingService.js` |
| `backend/src/middleware/validator.js` | Express middleware factories for required query & body parameters | `validateQueryParams`, `validateBodyParams` | None | `routes/api.js` |
| `backend/src/middleware/errorHandler.js` | Global Express error handler; masks 500 error details in `production` | `errorHandler` | `../utils/logger.js` | `server.js` |
| `backend/src/routes/api.js` | Defines all `/api/v1/*` routes (`/health`, `/geocode/search`, `/geocode/reverse`, `/routes`, `/safety/zones`, `/journeys/share`, `/journeys/:id`, `/support`) | `default` (`router`) | `express` (`Router`), `geocodeController.js`, `routingController.js`, `safetyController.js`, `sharingController.js`, `validator.js` | `server.js` |
| `backend/src/controllers/geocodeController.js` | Validates `q` / `lat` & `lon` and delegates to `geocodeService` | `search`, `reverse` | `../services/geocodeService.js` | `routes/api.js` |
| `backend/src/controllers/routingController.js` | Validates `[lat, lng]` `source` & `destination` arrays and delegates to `routingService` | `getRoutes` | `../services/routingService.js` | `routes/api.js` |
| `backend/src/controllers/safetyController.js` | Validates `coordinates` array and returns safety zones from `routingService` | `getSafetyZones` | `../services/routingService.js` | `routes/api.js` |
| `backend/src/controllers/sharingController.js` | Registers shared journeys (`share`) and retrieves them by ID (`getJourney`) | `share`, `getJourney` | `../services/sharingService.js` | `routes/api.js` |
| `backend/src/services/cacheService.js` | In-memory `Map` TTL cache with 1000-item FIFO eviction | `cacheService` (singleton instance of `CacheService`) | `../utils/logger.js` | `geocodeService.js`, `routingService.js` |
| `backend/src/services/geocodeService.js` | Proxies Nominatim `/search` and `/reverse` (`format=jsonv2`, 10s `AbortController` timeout, 1h cache, graceful fallback on reverse timeout/error) | `searchAddress`, `reverseGeocode` | `../config/config.js`, `../utils/logger.js`, `./cacheService.js` | `geocodeController.js` |
| `backend/src/services/routingService.js` | Proxies OSRM `/route/v1/foot/...` (6s timeout, 5m cache), synthesizes alternative route if only 1 returned, orders routes (`Safest`, `Fastest`, `Alternative`), and provides offline fallback routes | `calculateRoutes`, `getSafetyDataForRoute` (re-exported) | `../config/config.js`, `../utils/logger.js`, `./safetyService.js`, `./cacheService.js` | `routingController.js`, `safetyController.js` |
| `backend/src/services/safetyService.js` | Stores `AP_CITIES_DATA` (7 AP cities: Vijayawada, Visakhapatnam, Kakinada, Tirupati, Guntur, Nellore, Kurnool), generates dynamic safety fixtures for other locations, and scores routes (0–100) | `getDistance`, `getSafetyDataForRoute`, `evaluateRouteSafety` | `../utils/logger.js` | `routingService.js` |
| `backend/src/services/sharingService.js` | In-memory `Map` (`activeTrips`) storing shared journey payloads keyed by `TRK-<6-char>` | `registerSharedJourney`, `getSharedJourney` | `../utils/logger.js` | `sharingController.js` |

### 2.3 Frontend Files (`C:\Users\rites\Desktop\SF\frontend\`)

| File | Purpose | Exports | Imports | Depended On By |
|---|---|---|---|---|
| `frontend/package.json` | Frontend manifest (`safepath-frontend`, ESM, Vite 5) | N/A | N/A | Root `package.json`, Vite |
| `frontend/vite.config.js` | Configures Vite dev server on port `5173` and proxies `/api/v1` to `http://localhost:5000` | `default` (`defineConfig(...)`) | `vite` | Vite CLI |
| `frontend/index.html` | Main SPA HTML shell with sidebar (4 tabs), map container, SOS overlays, Leaflet CDN, FontAwesome CDN, Google Fonts, `style.css`, `chat.css`, and `/src/main.js` | N/A | `/src/styles/style.css`, `/src/styles/chat.css`, `/src/main.js` | Vite, `backend/src/server.js` |
| `frontend/public/favicon.svg` | Red circle SVG icon with white `"S"` | N/A | N/A | `frontend/index.html` |
| `frontend/src/main.js` | App bootstrapper: caches DOM refs, initializes contacts/map/markers/events/chat/i18n, handles geocoding autocomplete, routing, spectator mode, journey resume/tracking, sharing, and SOS | None (entry point) | `State.js`, `MapManager.js`, `MarkerManager.js`, `LayerManager.js`, `GeocodingService.js`, `RoutingService.js`, `LocationService.js`, `ShareService.js`, `RouteController.js`, `JourneyController.js`, `SOSController.js`, `ToastComponent.js`, `RouteCardComponent.js`, `ContactComponent.js`, `HistoryComponent.js`, `i18n.js`, `ChatWidget.js` | `frontend/index.html` |
| `frontend/src/config/constants.js` | Static app defaults | `DEFAULT_CENTER`, `DEFAULT_CONTACTS` | None | `MapManager.js`, `SOSController.js` |
| `frontend/src/state/State.js` | Segregated mutable state objects | `AppState`, `MapState`, `RouteState`, `JourneyState`, `SOSState` | None | `main.js`, `MapManager.js`, `MarkerManager.js`, `LayerManager.js`, `LocationService.js`, `RouteController.js`, `RouteRenderer.js`, `JourneyController.js`, `SOSController.js`, `i18n.js` |
| `frontend/src/map/MapManager.js` | Initializes Leaflet `#map`, OSM/Google tile layers, 5 layer groups, click handler, and `recenter()` | `MapManager` | `../state/State.js`, `../config/constants.js` | `main.js`, `JourneyController.js` |
| `frontend/src/map/MarkerManager.js` | Creates/updates/clears draggable source & destination Leaflet markers and `dragend` callbacks | `MarkerManager` | `../state/State.js` | `main.js` |
| `frontend/src/map/LayerManager.js` | Toggles `heatmap` (`crowdLayer`), `lighting` (`lightingLayer`), `police` (`policeLayer`) visibility and populates all 5 safety layers | `LayerManager` | `../state/State.js` | `main.js`, `RouteController.js` |
| `frontend/src/services/GeocodingService.js` | Calls `/api/v1/geocode/search` & `/reverse` with 8s timeout, 5m in-memory cache (max 200), and `localStorage` recent searches (`safepath_recent_searches`) | `GeocodingService` | None | `main.js` |
| `frontend/src/services/RoutingService.js` | Calls `POST /api/v1/routes` and `POST /api/v1/safety/zones` | `RoutingService` | None | `main.js`, `RouteController.js` |
| `frontend/src/services/LocationService.js` | Promisified `navigator.geolocation.getCurrentPosition` wrapper | `LocationService` | `../state/State.js` (imported, unused) | `main.js` |
| `frontend/src/services/ShareService.js` | Calls `POST /api/v1/journeys/share` and `GET /api/v1/journeys/:id` | `ShareService` | None | `main.js` |
| `frontend/src/routing/RouteController.js` | Fetches routes & safety zones, updates `RouteState`, populates `LayerManager`, draws routes via `RouteRenderer`, fits map bounds | `RouteController` | `../state/State.js`, `../services/RoutingService.js`, `../map/LayerManager.js`, `./RouteRenderer.js` | `main.js` |
| `frontend/src/routing/RouteRenderer.js` | Draws interactive Leaflet polylines on `MapState.routeLayer` and clears them | `RouteRenderer` | `../state/State.js` | `RouteController.js` |
| `frontend/src/tracking/JourneyController.js` | Interpolates route into ~25 steps, simulates 5-minute walk, persists `safepath_active_journey` in `localStorage`, emits progress & proximity alerts | `JourneyController`, `formatDuration` | `../state/State.js`, `../map/MapManager.js` | `main.js`, `RouteCardComponent.js` |
| `frontend/src/sos/SOSController.js` | Manages `safepath_contacts` & `safepath_sos_logs` in `localStorage`, 3s countdown with beep, Web Audio API dual-tone sawtooth siren | `SOSController`, `SOSState` | `../state/State.js`, `../config/constants.js` | `main.js` |
| `frontend/src/components/ToastComponent.js` | Shows/hides `#toast-banner` with timed auto-dismiss | `ToastComponent` | None | `main.js` |
| `frontend/src/components/RouteCardComponent.js` | Renders route cards into `#route-cards-list` with walking/vehicle duration, distance, and safety score badge | `RouteCardComponent` | `../tracking/JourneyController.js` (`formatDuration`) | `main.js` |
| `frontend/src/components/ContactComponent.js` | Renders emergency contacts in `#settings-contacts-list` and `#sos-contacts-list-preview` | `ContactComponent` | None | `main.js` |
| `frontend/src/components/HistoryComponent.js` | Renders SOS alert logs into `#sos-history-log` | `HistoryComponent` | None | `main.js` |
| `frontend/src/i18n/i18n.js` | Translation dictionary (`en`, `hi`, `ta`, `kn`, `te`) and `[data-i18n]` DOM updater | `translations`, `getTranslation`, `setLanguage`, `getCurrentLanguage`, `translatePage` | `../state/State.js` | `main.js` |
| `frontend/src/chat/ChatWidget.js` | Injects `#sp-chat-root` FAB & dialog; 3-level FAQ navigation (`menu` -> `subquestions` -> `answer`) + support form | `mount` | `./faqData.js`, `./ChatController.js` | `main.js` |
| `frontend/src/chat/ChatController.js` | Validates support form fields and submits `POST /api/v1/support` | `submitSupportRequest` | None | `ChatWidget.js` |
| `frontend/src/chat/faqData.js` | Static 5-category FAQ knowledge base (`how-safepath-works`, `safety-scores`, `navigation`, `emergency-sos`, `journey-sharing`) | `FAQ_CATEGORIES` | None | `ChatWidget.js` |
| `frontend/src/styles/style.css` | Master dark-theme glassmorphic CSS (CSS variables, sidebar, cards, SOS overlays, Leaflet overrides, responsive mobile sheet) | N/A | N/A | `frontend/index.html` |
| `frontend/src/styles/chat.css` | Scoped `.sp-*` CSS for the FAQ chatbot FAB, window, bubbles, and support form | N/A | N/A | `frontend/index.html` |

### 2.4 Legacy Root Files & Documentation (`C:\Users\rites\Desktop\SF\js\`, `css\`, `docs\`)

| File | Purpose | Exports | Imports | Depended On By |
|---|---|---|---|---|
| `js/app.js` | Legacy monolithic frontend orchestrator (calls Nominatim directly, uses `state` local object) | None (entry point) | `./map.js`, `./routing.js`, `./mockData.js`, `./sos.js`, `./sharing.js`, `./i18n.js` | `index.html` (root) |
| `js/map.js` | Legacy Leaflet map, CartoDB Dark Matter / Google tiles, layer groups, draggable markers | `routeLayer`, `initMap`, `recenterMap`, `getMap`, `setSourceMarker`, `setDestinationMarker`, `registerMarkerMovedCallback`, `clearSearchMarkers`, `toggleLayer`, `repopulateSafetyLayers`, `setMapTileStyle` | `./mockData.js` | `js/app.js`, `js/routing.js`, `js/sharing.js` |
| `js/routing.js` | Legacy direct OSRM client, safety evaluator, simulated alternative, offline fallback, polyline drawer | `getDistance`, `formatDuration`, `getRoutes`, `drawRoutesOnMap` | `./mockData.js`, `./map.js` | `js/app.js`, `js/sharing.js` |
| `js/mockData.js` | Legacy AP cities safety dataset + mutable runtime arrays + dynamic safety generator | `DEFAULT_CENTER`, `DEMO_LOCATIONS`, `policeStations`, `wellLitPoints`, `transitHubs`, `crowdDensityZones`, `highRiskZones`, `restoreDefaultSafetyData`, `setDynamicSafetyData` | None | `js/app.js`, `js/map.js`, `js/routing.js`, `js/sharing.js` |
| `js/sos.js` | Legacy SOS contacts, countdown, Web Audio siren, and `localStorage` logs | `initContacts`, `getContacts`, `addContact`, `removeContact`, `startSOSCountdown`, `cancelSOSCountdown`, `startEmergencySiren`, `stopEmergencySiren`, `toggleSirenMute`, `logSOSAlert`, `getSOSLogs` | None | `js/app.js` |
| `js/sharing.js` | Legacy journey interpolation, 5-min step simulation, proximity checks, and client-side tracking URL generator | `startJourneySimulation`, `stopJourneySimulation`, `generateTrackingLink` | `./map.js`, `./routing.js`, `./mockData.js` | `js/app.js` |
| `js/i18n.js` | Legacy 5-language dictionary & translator (stores `currentLanguage` locally instead of `AppState`) | `translations`, `getTranslation`, `setLanguage`, `getCurrentLanguage`, `translatePage` | None | `js/app.js` |
| `css/style.css` | Legacy copy of master stylesheet | N/A | N/A | `index.html` (root) |
| `docs/*.md` | 7 markdown docs (`api.md`, `architecture.md`, `backend.md`, `deployment.md`, `frontend.md`, `routing-flow.md`, `tech-stack.md`) | N/A | N/A | Reference documentation |

---

## 3. Frontend-to-Backend Relationship Map

All active frontend network communication goes through relative `/api/v1/*` endpoints. In development, Vite (`frontend/vite.config.js`) proxies `/api/v1` to `http://localhost:5000`. In production, Express (`backend/src/server.js`) serves both `/api/v1` and the static `frontend/dist/` bundle on the same origin.

| Frontend Caller | HTTP Method & Path | Backend Route (`api.js`) | Backend Controller | Backend Service | External API / Store |
|---|---|---|---|---|---|
| `GeocodingService.search(query)` | `GET /api/v1/geocode/search?q=...` | `GET /geocode/search` (`validateQueryParams(['q'])`) | `geocodeController.search` | `geocodeService.searchAddress` | Nominatim `/search` + `cacheService` (1h TTL) |
| `GeocodingService.reverse(lat, lon)` | `GET /api/v1/geocode/reverse?lat=...&lon=...` | `GET /geocode/reverse` (`validateQueryParams(['lat', 'lon'])`) | `geocodeController.reverse` | `geocodeService.reverseGeocode` | Nominatim `/reverse` + `cacheService` (1h TTL) |
| `RoutingService.getRoutes(source, destination)` | `POST /api/v1/routes` | `POST /routes` (`validateBodyParams(['source', 'destination'])`) | `routingController.getRoutes` | `routingService.calculateRoutes` + `safetyService` | OSRM `/route/v1/foot/...` + `cacheService` (5m TTL) |
| `RoutingService.getSafetyZones(coordinates)` | `POST /api/v1/safety/zones` | `POST /safety/zones` | `safetyController.getSafetyZones` | `routingService.getSafetyDataForRoute` (`safetyService`) | `AP_CITIES_DATA` / dynamic generator |
| `ShareService.shareJourney(routeId, routes)` | `POST /api/v1/journeys/share` | `POST /journeys/share` (`validateBodyParams(['routeId', 'routes'])`) | `sharingController.share` | `sharingService.registerSharedJourney` | `activeTrips` in-memory `Map` |
| `ShareService.getSharedJourney(id)` | `GET /api/v1/journeys/:id` | `GET /journeys/:id` | `sharingController.getJourney` | `sharingService.getSharedJourney` | `activeTrips` in-memory `Map` |
| `ChatController.submitSupportRequest(...)` | `POST /api/v1/support` | `POST /support` (`validateBodyParams(['name', 'email', 'subject', 'description'])`) | Inline handler in `api.js` | Console log + ticket ID generation | Server stdout |
| Browser navigation (`/spectator?tripId=...`) | `GET /spectator` | `app.get('/spectator')` in `server.js` | Express static `sendFile` | N/A | `frontend/dist/index.html` (or `frontend/index.html`) |
| *(Backend health)* | `GET /health` or `GET /api/v1/health` | `server.js` redirect -> `api.js` `/health` | Inline handler in `api.js` | N/A | `process.uptime()` |

---

## 4. Complete Module Dependency Graph

### 4.1 Frontend Module Dependency Graph

```mermaid
flowchart TD
    HTML[frontend/index.html] --> MAIN[src/main.js]
    HTML --> STYLE[src/styles/style.css]
    HTML --> CHATCSS[src/styles/chat.css]

    MAIN --> STATE[src/state/State.js]
    MAIN --> MAPMGR[src/map/MapManager.js]
    MAIN --> MARKERMGR[src/map/MarkerManager.js]
    MAIN --> LAYERMGR[src/map/LayerManager.js]
    MAIN --> GEOSVC[src/services/GeocodingService.js]
    MAIN --> ROUTESVC[src/services/RoutingService.js]
    MAIN --> LOCSVC[src/services/LocationService.js]
    MAIN --> SHARESVC[src/services/ShareService.js]
    MAIN --> ROUTECTRL[src/routing/RouteController.js]
    MAIN --> JOURNEYCTRL[src/tracking/JourneyController.js]
    MAIN --> SOSCTRL[src/sos/SOSController.js]
    MAIN --> TOAST[src/components/ToastComponent.js]
    MAIN --> ROUTECARD[src/components/RouteCardComponent.js]
    MAIN --> CONTACTCOMP[src/components/ContactComponent.js]
    MAIN --> HISTCOMP[src/components/HistoryComponent.js]
    MAIN --> I18N[src/i18n/i18n.js]
    MAIN --> CHATWIDGET[src/chat/ChatWidget.js]

    MAPMGR --> STATE
    MAPMGR --> CONST[src/config/constants.js]
    MARKERMGR --> STATE
    LAYERMGR --> STATE
    LOCSVC --> STATE
    I18N --> STATE

    ROUTECTRL --> STATE
    ROUTECTRL --> ROUTESVC
    ROUTECTRL --> LAYERMGR
    ROUTECTRL --> ROUTEREND[src/routing/RouteRenderer.js]
    ROUTEREND --> STATE

    JOURNEYCTRL --> STATE
    JOURNEYCTRL --> MAPMGR

    SOSCTRL --> STATE
    SOSCTRL --> CONST

    ROUTECARD --> JOURNEYCTRL

    CHATWIDGET --> FAQDATA[src/chat/faqData.js]
    CHATWIDGET --> CHATCTRL[src/chat/ChatController.js]
```

### 4.2 Backend Module Dependency Graph

```mermaid
flowchart TD
    SERVER[src/server.js] --> CONFIG[src/config/config.js]
    SERVER --> LOGGER[src/utils/logger.js]
    SERVER --> API[src/routes/api.js]
    SERVER --> ERR[src/middleware/errorHandler.js]

    ERR --> LOGGER

    API --> VALIDATOR[src/middleware/validator.js]
    API --> GEOCTRL[src/controllers/geocodeController.js]
    API --> ROUTECTRL_B[src/controllers/routingController.js]
    API --> SAFETYCTRL[src/controllers/safetyController.js]
    API --> SHARECTRL[src/controllers/sharingController.js]

    GEOCTRL --> GEOSVC_B[src/services/geocodeService.js]
    ROUTECTRL_B --> ROUTESVC_B[src/services/routingService.js]
    SAFETYCTRL --> ROUTESVC_B
    SHARECTRL --> SHARESVC_B[src/services/sharingService.js]

    GEOSVC_B --> CONFIG
    GEOSVC_B --> LOGGER
    GEOSVC_B --> CACHE[src/services/cacheService.js]

    ROUTESVC_B --> CONFIG
    ROUTESVC_B --> LOGGER
    ROUTESVC_B --> SAFETYSVC[src/services/safetyService.js]
    ROUTESVC_B --> CACHE

    CACHE --> LOGGER
    SAFETYSVC --> LOGGER
    SHARESVC_B --> LOGGER
```

---

## 5. Entry Points (Frontend & Backend)

1. **Active Frontend Entry Point**:
   - **HTML**: `C:\Users\rites\Desktop\SF\frontend\index.html` (line 417: `<script type="module" src="/src/main.js"></script>`).
   - **JS**: `C:\Users\rites\Desktop\SF\frontend\src\main.js` — attaches a `DOMContentLoaded` listener that initializes DOM references, `SOSController.initContacts()`, `MapManager.init(...)`, `MarkerManager.registerMarkerMovedCallback(...)`, event handlers, `ChatWidget.mount()`, `translatePage('en')`, spectator URL parameter handling, and active journey resumption from `localStorage`.
2. **Active Backend Entry Point**:
   - **JS**: `C:\Users\rites\Desktop\SF\backend\src\server.js` (referenced by `backend/package.json` `"main": "src/server.js"` and root `package.json` `"start": "node backend/src/server.js"`).
   - Configures Express middleware, mounts static client assets (`frontend/dist` if present, otherwise `frontend/`), mounts legacy `/css` and `/js` folders, mounts `/api/v1` routes, handles `/health`, `/spectator`, and `*` SPA fallback, registers `errorHandler`, and calls `app.listen(config.port)`.
3. **Legacy Prototype Entry Point**:
   - **HTML**: `C:\Users\rites\Desktop\SF\index.html` (line 413: `<script type="module" src="js/app.js"></script>`).
   - **JS**: `C:\Users\rites\Desktop\SF\js\app.js` — standalone client-side version without the Express backend.

---

## 6. Configuration Files and Their Effect

| File | Effect |
|---|---|
| `C:\Users\rites\Desktop\SF\package.json` | Defines the root workspace scripts (`install:all`, `dev:backend`, `dev:frontend`, `start`) to coordinate both `backend/` and `frontend/`. |
| `C:\Users\rites\Desktop\SF\frontend\package.json` | Configures `"type": "module"`, Vite dev/build/preview scripts, and lists `vite` as a devDependency. |
| `C:\Users\rites\Desktop\SF\frontend\vite.config.js` | Sets Vite root to `./`, binds dev server to port `5173`, and proxies `/api/v1/*` requests to `http://localhost:5000` (`changeOrigin: true`). |
| `C:\Users\rites\Desktop\SF\backend\package.json` | Configures `"type": "module"`, `"main": "src/server.js"`, and `start`/`dev` scripts. |
| `C:\Users\rites\Desktop\SF\backend\src\config\config.js` | Invokes `dotenv.config()` and exports `config` with defaults for `port`, `env`, `clientUrl`, `osrmBaseUrl`, and `nominatimBaseUrl`. |
| `C:\Users\rites\Desktop\SF\backend\.env.example` | Documents expected backend environment variables for local `.env` creation. |
| `C:\Users\rites\Desktop\SF\frontend\src\config\constants.js` | Defines `DEFAULT_CENTER` (`[16.5062, 80.6480]`, Vijayawada) and `DEFAULT_CONTACTS` (Mom, Local Security Office, National Emergency / ERSS `100`, Women Helpline `181`). |
| `C:\Users\rites\Desktop\SF\.gitignore` | Prevents committing `node_modules/`, `dist/`, `build/`, `.env*`, editor configs, and OS metadata files. |

---

## 7. Environment Variables Used

| Variable | Defined / Referenced In | Default Value | Purpose |
|---|---|---|---|
| `PORT` | `backend/.env.example`, `backend/src/config/config.js` | `5000` | HTTP port for the Express server (`app.listen(config.port)`). |
| `NODE_ENV` | `backend/.env.example`, `backend/src/config/config.js`, `backend/src/routes/api.js`, `backend/src/middleware/errorHandler.js` | `'development'` | Controls environment label in `/api/v1/health`, startup log, and hides 500 error messages when `'production'`. |
| `CLIENT_URL` | `backend/.env.example`, `backend/src/config/config.js` | `'http://localhost:5173'` | Stored in `config.clientUrl` (currently not referenced elsewhere in backend code). |
| `CORS_ORIGIN` | `backend/.env.example`, `backend/src/server.js` | `'*'` | Sets `origin` in Express `cors()` middleware. |
| `OSRM_BASE_URL` | `backend/.env.example`, `backend/src/config/config.js` | `'https://router.projectosrm.org'` | Base URL for OSRM walking route requests in `routingService.js`. |
| `NOMINATIM_BASE_URL` | `backend/.env.example`, `backend/src/config/config.js` | `'https://nominatim.openstreetmap.org'` | Base URL for Nominatim `/search` and `/reverse` requests in `geocodeService.js`. |

> **Frontend**: No `import.meta.env` or `.env` variables are used in `frontend/`. Frontend constants are hardcoded in `frontend/src/config/constants.js` and `frontend/vite.config.js`.

---

## 8. `package.json` Analysis (Frontend & Backend)

### 8.1 Root (`C:\Users\rites\Desktop\SF\package.json`)
- **Name**: `safepath-navigator` (`1.0.0`, ISC license)
- **Dependencies**: None.

### 8.2 Backend (`C:\Users\rites\Desktop\SF\backend\package.json`)
- **Name**: `safepath-backend` (`1.0.0`, ESM)
- **Dependencies**:
  - `express` (`^4.19.2`): HTTP server, routing (`/api/v1`), JSON/URL-encoded body parsing, static file serving, and error middleware.
  - `cors` (`^2.8.5`): Enables Cross-Origin Resource Sharing for `GET`, `POST`, `OPTIONS` requests.
  - `dotenv` (`^16.4.5`): Loads environment variables from `.env` into `process.env` in `config.js`.
  - `morgan` (`^1.10.0`): HTTP request logger middleware (`'dev'` format) in `server.js`.
- **Note**: Uses Node.js built-in `fetch` and `AbortController` / `AbortSignal.timeout` (requires Node 18+).

### 8.3 Frontend (`C:\Users\rites\Desktop\SF\frontend\package.json`)
- **Name**: `safepath-frontend` (`1.0.0`, ESM)
- **Dependencies**:
  - `safepath-navigator` (`file:..`): Local file reference to the root workspace package.
- **DevDependencies**:
  - `vite` (`^5.2.11`): Development server with HMR, `/api/v1` proxy, and production bundler (`dist/`).
- **External Browser Libraries (loaded via CDN in `frontend/index.html`)**:
  - **Leaflet** (`1.9.4` CSS & JS from `unpkg.com`): Interactive map, markers, circles, polylines, layer groups, and popups.
  - **FontAwesome** (`6.4.0` CSS from `cdnjs.cloudflare.com`): UI icons across sidebar, markers, SOS overlays, and chat widget.
  - **Google Fonts**: `Inter` and `Outfit` font families.

---

## 9. All Script Commands and What They Do

### Root (`C:\Users\rites\Desktop\SF\package.json`)
| Command | Underlying Script | What It Does |
|---|---|---|
| `npm run install:all` | `npm install --prefix backend && npm install --prefix frontend` | Installs npm dependencies for both `backend/` and `frontend/`. |
| `npm run dev:backend` | `npm run dev --prefix backend` | Starts the Express backend server (`node src/server.js`) on port `5000`. |
| `npm run dev:frontend` | `npm run dev --prefix frontend` | Starts the Vite dev server (`vite --port 5173`) with `/api/v1` proxied to `localhost:5000`. |
| `npm start` | `node backend/src/server.js` | Starts the backend server directly from the root directory (serves `frontend/dist/` if built, else `frontend/`). |

### Backend (`C:\Users\rites\Desktop\SF\backend\package.json`)
| Command | Underlying Script | What It Does |
|---|---|---|
| `npm start` | `node src/server.js` | Launches the Express API & static server. |
| `npm run dev` | `node src/server.js` | Identical to `start`; launches the Express server without a file watcher. |

### Frontend (`C:\Users\rites\Desktop\SF\frontend\package.json`)
| Command | Underlying Script | What It Does |
|---|---|---|
| `npm run dev` | `vite --port 5173` | Starts Vite development server on port `5173`. |
| `npm run build` | `vite build` | Bundles the frontend into `frontend/dist/` for production serving. |
| `npm run preview` | `vite preview` | Serves the built `frontend/dist/` locally via Vite to preview the production bundle. |

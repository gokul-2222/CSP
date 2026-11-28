# SafePath – Personal Safety Route Navigation Platform
## Technical Documentation Report: 04 — Codebase Inventory & Module-by-Module Analysis

---

### 1. Complete Physical Directory Tree

The following directory tree reflects the verified filesystem layout of the project at `C:\Users\rites\Desktop\SF` (excluding `.git/` and `node_modules/`):

```text
SF/
├── .gitignore                                 # Git version control ignore definitions
├── README.md                                  # Top-level repository overview and quick start guide
├── package.json                               # Root workspace monorepo orchestration script definitions
├── package-lock.json                          # Root dependency lockfile
├── verify.ps1                                 # Automated 13-test live API verification PowerShell script
├── test-api.ps1                               # API test harness for endpoint diagnostics
│
├── backend/                                   # Node.js + Express API Gateway Service
│   ├── .env                                   # Local runtime environment variables (PORT, URLs)
│   ├── .env.example                           # Template configuration for environment deployment
│   ├── package.json                           # Backend dependency definitions and start scripts
│   ├── package-lock.json                      # Backend dependency lockfile
│   └── src/
│       ├── server.js                          # Express application bootstrap, static file mount, middleware
│       ├── config/
│       │   └── config.js                      # Centralized environment variable loader and defaults
│       ├── controllers/
│       │   ├── geocodeController.js           # Nominatim search and reverse geocode request handler
│       │   ├── routingController.js           # OSRM path calculation request handler
│       │   ├── safetyController.js            # Spatial safety features extraction handler
│       │   └── sharingController.js           # Spectator journey creation and retrieval handler
│       ├── middleware/
│       │   ├── errorHandler.js                # Centralized Express error interceptor and JSON formatter
│       │   └── validator.js                   # Request query and body parameter strict validation
│       ├── routes/
│       │   └── api.js                         # REST route mapping for /api/v1/* endpoints
│       ├── services/
│       │   ├── cacheService.js                # In-memory Map cache with TTL and FIFO eviction
│       │   ├── geocodeService.js              # Nominatim API client with AbortController timeout & retry
│       │   ├── routingService.js              # OSRM foot routing client with offline vector fallback
│       │   ├── safetyService.js               # 5-factor spatial safety scoring engine and spatial fixtures
│       │   └── sharingService.js              # In-memory spectator trip registry
│       └── utils/
│           └── logger.js                      # Standardized ISO timestamp console logger
│
├── frontend/                                  # Vite-powered Single Page Application (Client)
│   ├── index.html                             # Main application HTML shell, Leaflet CDN links, modals
│   ├── vite.config.js                         # Vite dev server configuration and /api/v1 reverse proxy
│   ├── package.json                           # Frontend scripts (dev, build, preview) and devDependencies
│   ├── package-lock.json                      # Frontend dependency lockfile
│   ├── public/
│   │   └── favicon.svg                        # SVG shield vector favicon
│   ├── dist/                                  # Optimized production compilation bundle
│   │   ├── index.html
│   │   └── assets/
│   │       ├── index-CUrBbyUn.js
│   │       └── index-y06GZGFs.css
│   └── src/
│       ├── main.js                            # Application bootstrapper, DOM cache, event wiring
│       ├── chat/                              # Hierarchical FAQ Chatbot & Customer Support
│       │   ├── ChatController.js              # Support form HTTP client and validation
│       │   ├── ChatWidget.js                  # 3-level FAQ interactive state navigator and DOM manager
│       │   └── faqData.js                     # 5 categories × 5 subquestions hierarchical knowledge base
│       ├── components/                        # UI Renderers and Dynamic DOM Builders
│       │   ├── ContactComponent.js            # Emergency contact list card and remove buttons
│       │   ├── HistoryComponent.js            # SOS security incident alert history log
│       │   ├── RouteCardComponent.js          # Route comparison cards and safety factor progress bars
│       │   └── ToastComponent.js              # Floating toast notification banner
│       ├── config/
│       │   └── constants.js                   # Map defaults, center coordinates, national emergency helplines
│       ├── i18n/
│       │   └── i18n.js                        # 5-language localization dictionary (EN, HI, TA, KN, TE)
│       ├── map/                               # Leaflet Geospatial Management Subsystem
│       │   ├── LayerManager.js                # Safety overlay groups (police, lighting, crowd, risk)
│       │   ├── MapManager.js                  # Leaflet map instance initializer, tile layers, recenter
│       │   └── MarkerManager.js               # Draggable source/destination pins, pulses, popups
│       ├── routing/                           # Path Computation and Rendering
│       │   ├── RouteController.js             # Route query coordinator, selection, and map bounding
│       │   └── RouteRenderer.js               # SVG polyline path renderer with safety color styling
│       ├── services/                          # Frontend HTTP Client Wrappers
│       │   ├── GeocodingService.js            # Client-side wrapper for /api/v1/geocode/*
│       │   ├── LocationService.js             # Browser HTML5 Geolocation wrapper
│       │   ├── RoutingService.js              # Client-side wrapper for /api/v1/routes & /safety/zones
│       │   └── ShareService.js                # Client-side wrapper for /api/v1/journeys/*
│       ├── sos/                               # Emergency Distress Subsystem
│       │   └── SOSController.js               # 3s countdown, Web Audio oscillator siren, contacts store
│       ├── state/
│       │   └── State.js                       # Centralized reactive state stores (MapState, RouteState, etc.)
│       ├── styles/                            # Design Tokens and Layout CSS
│       │   ├── chat.css                       # FAQ widget styles, FAB, level transitions, support form
│       │   └── style.css                      # Master dark-theme, glassmorphism, responsive grid layout
│       └── tracking/                          # Live Journey Subsystem
│           └── JourneyController.js           # 25-step coordinate interpolator, proximity event emitter
│
├── docs/                                      # Engineering Specifications & Architectural Documentation
│   ├── api.md                                 # REST API endpoint contracts and JSON schema examples
│   ├── architecture.md                        # High-level architecture overview and state flow
│   ├── backend.md                             # Backend module layout and scaling plans
│   ├── deployment.md                          # Installation, runtime ports, and deployment instructions
│   ├── frontend.md                            # Frontend module layout and event communication
│   ├── routing-flow.md                        # Safety scoring mathematical breakdown and step workflow
│   └── tech-stack.md                          # Technology choice matrix, trade-offs, and alternatives
│
├── css/ & js/                                 # Root Monolithic Implementation (Pre-refactor baseline)
│   ├── css/style.css                          # Legacy CSS stylesheet
│   ├── js/app.js                              # Monolithic script coordinating all features
│   ├── js/i18n.js                             # Monolithic i18n dictionary
│   ├── js/map.js                              # Monolithic Leaflet map handler
│   ├── js/mockData.js                         # Mock safety data fixtures
│   ├── js/routing.js                          # Monolithic routing logic
│   ├── js/sharing.js                          # Monolithic trip sharing
│   └── js/sos.js                              # Monolithic SOS handler
```

---

### 2. Comprehensive File-by-File Analysis

#### 2.1 Backend Modules

##### `backend/src/server.js`
- **Location:** `backend/src/server.js` (70 lines)
- **Purpose:** Entrypoint for the Express API server. Bootstraps middleware, static file hosting, route mounting, and lifecycle logging.
- **Key Functions / Constructs:** Express app instance, static directory resolution (`fs.existsSync(distPath)`), route mounting (`app.use('/api/v1', apiRouter)`), SPA fallback routing (`app.get('*', ...)`).
- **Dependencies:** `express`, `cors`, `morgan`, `path`, `fs`, `url`, `config.js`, `logger.js`, `routes/api.js`, `errorHandler.js`.
- **Inputs & Outputs:** Listens for HTTP requests on port 5000; returns JSON payloads, static files, or redirects to `/api/v1/health`.
- **Role:** Central gateway through which all network requests from Vite or external users pass.

##### `backend/src/config/config.js`
- **Location:** `backend/src/config/config.js` (10 lines)
- **Purpose:** Centralized configuration provider parsing environment variables from `.env` using `dotenv`.
- **Key Exports:** `config` object containing `port` (default 5000), `env` (`development`), `clientUrl`, `osrmBaseUrl`, `nominatimBaseUrl`.
- **Dependencies:** `dotenv`.
- **Role:** Eliminates hardcoded URLs or ports across the backend.

##### `backend/src/routes/api.js`
- **Location:** `backend/src/routes/api.js` (55 lines)
- **Purpose:** Defines the HTTP REST routing table for all `/api/v1/*` endpoints.
- **Endpoints Defined:**
  - `GET /health`: Server health check.
  - `GET /geocode/search`: Autocomplete geocoding proxy.
  - `GET /geocode/reverse`: Reverse coordinate geocoding proxy.
  - `POST /routes`: Route calculation and safety analysis.
  - `POST /safety/zones`: Spatial safety features query.
  - `POST /journeys/share`: Live journey sharing registration.
  - `GET /journeys/:id`: Spectator trip retrieval.
  - `POST /support`: Customer support ticket dispatch.
- **Dependencies:** `express.Router`, controllers (`geocodeController`, `routingController`, `safetyController`, `sharingController`), `validator.js`.

##### `backend/src/controllers/geocodeController.js`
- **Location:** `backend/src/controllers/geocodeController.js` (59 lines)
- **Purpose:** Request controller for address search and reverse geocoding.
- **Key Functions:**
  - `search(req, res, next)`: Validates query string `q` and calls `geocodeService.searchAddress`.
  - `reverse(req, res, next)`: Validates latitude/longitude parameters and calls `geocodeService.reverseGeocode`.
- **Inputs & Outputs:** Extracts query parameters; sends JSON `{ status: 'success', data: [...] }` or passes error to `errorHandler`.

##### `backend/src/controllers/routingController.js`
- **Location:** `backend/src/controllers/routingController.js` (44 lines)
- **Purpose:** Request controller for multi-route calculation.
- **Key Functions:** `getRoutes(req, res, next)` validates `source` and `destination` coordinate arrays, verifying they are valid numeric lat/lng pairs within geographic bounds ([-90, 90], [-180, 180]).
- **Dependencies:** `routingService.js`.

##### `backend/src/controllers/safetyController.js`
- **Location:** `backend/src/controllers/safetyController.js` (19 lines)
- **Purpose:** Returns the contextual safety fixtures (police, lights, transit, crowd, risk) for a given route polyline.
- **Key Functions:** `getSafetyZones(req, res, next)` calls `getSafetyDataForRoute(coordinates)`.

##### `backend/src/controllers/sharingController.js`
- **Location:** `backend/src/controllers/sharingController.js` (39 lines)
- **Purpose:** Handles spectator trip link creation and lookup.
- **Key Functions:**
  - `share(req, res, next)`: Registers trip with route data and returns a token and spectator URL.
  - `getJourney(req, res, next)`: Retrieves stored journey session by ID.

##### `backend/src/services/geocodeService.js`
- **Location:** `backend/src/services/geocodeService.js` (213 lines)
- **Purpose:** Client service communicating with OpenStreetMap Nominatim.
- **Key Functions:**
  - `searchAddress(query)`: Queries Nominatim `/search` with `format=jsonv2`, `addressdetails=1`, `limit=10`, enforcing a 10s `AbortController` timeout and caching results for 1 hour. Handles HTTP 429 rate-limiting gracefully.
  - `reverseGeocode(lat, lon)`: Queries Nominatim `/reverse` with coordinates and returns human-readable street names. Contains a fallback mechanism that returns coordinate strings if Nominatim times out.

##### `backend/src/services/routingService.js`
- **Location:** `backend/src/services/routingService.js` (297 lines)
- **Purpose:** Orchestrates route queries with OSRM and generates offline fallback routes.
- **Key Functions:**
  - `calculateRoutes(sourceCoords, destCoords)`: Checks in-memory cache, queries OSRM `/route/v1/foot/` with a 6s timeout, requests alternatives, attaches safety scores, and sorts routes.
  - `getFallbackRoutes(sourceCoords, destCoords)`: Generates 3 deterministic geometric paths (direct vector for fastest, positive sine offset for safest, negative sine offset for alternative) when OSRM is offline.
  - `orderRoutes(routes)`: Designates routes as "Safest Route", "Balanced Route", and "Fast Route".

##### `backend/src/services/safetyService.js`
- **Location:** `backend/src/services/safetyService.js` (421 lines)
- **Purpose:** The computational core of the safety engine.
- **Key Functions:**
  - `getDistance(c1, c2)`: Haversine distance calculation in meters between two lat/lng coordinates.
  - `getSafetyDataForRoute(routeCoords)`: Identifies the closest Andhra Pradesh municipal fixture set (Vijayawada, Visakhapatnam, Kakinada, Tirupati, Guntur, Nellore, Kurnool) or dynamically synthesizes safety fixtures.
  - `evaluateRouteSafety(coordinates, safetyData)`: Samples route vertices every ~15th step and calculates proximities to police stations, lighting corridors, transit stops, crowd zones, and danger zones. Computes scores using the 35/25/20/10/10 weighting formula.

##### `backend/src/services/sharingService.js`
- **Location:** `backend/src/services/sharingService.js` (25 lines)
- **Purpose:** In-memory spectator store.
- **Key Functions:**
  - `registerSharedJourney(routeId, routes)`: Generates random ID `TRK-XXXXXX` and stores trip data.
  - `getSharedJourney(id)`: Retrieves trip object by ID.

##### `backend/src/services/cacheService.js`
- **Location:** `backend/src/services/cacheService.js` (61 lines)
- **Purpose:** In-memory caching with TTL expiration and 1000-entry capacity limit.

##### `backend/src/middleware/validator.js`
- **Location:** `backend/src/middleware/validator.js` (35 lines)
- **Purpose:** Strict request parameter validation ensuring `!== undefined && !== ''`.

##### `backend/src/middleware/errorHandler.js`
- **Location:** `backend/src/middleware/errorHandler.js` (20 lines)
- **Purpose:** Catches errors, logs stack traces, and emits standardized JSON `{ status: 'error', statusCode, message }`.

---

#### 2.2 Frontend Modules

##### `frontend/src/main.js`
- **Location:** `frontend/src/main.js` (904 lines)
- **Purpose:** Main orchestration module binding the DOM to controllers, services, and map managers.
- **Key Functions:** `initializeDOM()`, `setupEventHandlers()`, `handleMapClick(latlng)`, `handleMarkerDragged(type, latlng)`, `searchAddress(type, query)`, `calculateAndDisplayRoutes()`, `startJourney(...)`, `shareLiveJourneyLink()`, `activateSOSOverlay()`, `triggerActiveSOS()`.

##### `frontend/src/map/MapManager.js`
- **Location:** `frontend/src/map/MapManager.js` (59 lines)
- **Purpose:** Initializes the Leaflet map on `#map`, sets view to Vijayawada default (`[16.5062, 80.6480]`), attaches standard OpenStreetMap raster tile layer (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`), and initializes layer groups.

##### `frontend/src/map/MarkerManager.js`
- **Location:** `frontend/src/map/MarkerManager.js` (85 lines)
- **Purpose:** Manages draggable starting point (blue) and destination (red) map markers using FontAwesome divIcons. Handles `dragend` callbacks.

##### `frontend/src/map/LayerManager.js`
- **Location:** `frontend/src/map/LayerManager.js` (105 lines)
- **Purpose:** Populates and toggles Leaflet overlay layers:
  - Police: Blue shield icon markers.
  - Lighting: Yellow lightbulb markers.
  - Transit: Bus icon markers.
  - Crowd: Yellow/amber dashed circles representing crowd density.
  - High-Risk: Red dashed circles representing danger zones.

##### `frontend/src/routing/RouteController.js`
- **Location:** `frontend/src/routing/RouteController.js` (48 lines)
- **Purpose:** Coordinates route calculation, passes results to `RouteRenderer`, fetches safety zones, and fits map zoom boundaries.

##### `frontend/src/routing/RouteRenderer.js`
- **Location:** `frontend/src/routing/RouteRenderer.js` (75 lines)
- **Purpose:** Renders multi-colored SVG polylines on Leaflet:
  - Safest Route: Emerald Green (`#10b981`), weight 6.
  - Balanced Route: Amber (`#f59e0b`), weight 5.
  - Fast Route: Indigo (`#6366f1`), weight 5.
  - Unselected Routes: Subdued opacity (0.45).

##### `frontend/src/sos/SOSController.js`
- **Location:** `frontend/src/sos/SOSController.js` (182 lines)
- **Purpose:** Manages emergency state, contacts CRUD in `localStorage`, 3-second countdown timer, and synthesizes the emergency siren using the Web Audio API (`AudioContext`).

##### `frontend/src/tracking/JourneyController.js`
- **Location:** `frontend/src/tracking/JourneyController.js` (183 lines)
- **Purpose:** Simulates live pedestrian walking along route coordinates. Uses linear interpolation to generate 25 smooth stepping points, moves an animated walker marker, updates progress metrics, and emits live feed security alerts when passing near police, lighting, or risk zones.

##### `frontend/src/chat/ChatWidget.js`
- **Location:** `frontend/src/chat/ChatWidget.js` (360 lines)
- **Purpose:** Hierarchical 3-level FAQ chatbot and customer support form UI. Mounts floating FAB, manages views (`menu`, `subquestions`, `answer`, `support`), maintains message history, and animates transitions.

##### `frontend/src/chat/faqData.js`
- **Location:** `frontend/src/chat/faqData.js` (176 lines)
- **Purpose:** Hierarchical FAQ knowledge base containing 5 categories and 25 detailed question-answer pairs explaining SafePath.

##### `frontend/src/chat/ChatController.js`
- **Location:** `frontend/src/chat/ChatController.js` (57 lines)
- **Purpose:** Validates customer support form fields and submits HTTP POST requests to `/api/v1/support`.

# SafePath – Personal Safety Route Navigation Platform
## Technical Documentation Report: 02 — Technology Stack Analysis

---

### 1. Architectural Stack Matrix

The SafePath platform employs a decoupled, modular full-stack web architecture. Every component has been selected to ensure high runtime performance, zero commercial licensing fees, minimal bandwidth consumption on mobile networks, and rapid client execution.

```
+-----------------------------------------------------------------------------------+
|                                PRESENTATION TIER                                  |
|   • HTML5, CSS3 (Glassmorphism & CSS Custom Properties Design Tokens)             |
|   • Vanilla JavaScript (ES6+ Native Modules, Zero Framework Overhead)             |
|   • Leaflet.js v1.9.4 (Interactive Geospatial Canvas & SVG Vector Layers)         |
|   • FontAwesome 6.4.0 (Vector Iconography) | Outfit & Inter (Google Fonts)        |
+-----------------------------------------------------------------------------------+
                                         │
                         HTTP / REST API Proxy Requests
                         Vite Reverse Proxy (Port 5173 ──► 5000)
                                         ▼
+-----------------------------------------------------------------------------------+
|                                APPLICATION TIER                                   |
|   • Node.js v18+ Runtime Environment (ECMAScript Modules `type: module`)          |
|   • Express.js v4.19.2 (RESTful Micro-Routing Engine & API Gateway)               |
|   • Custom In-Memory Spatial Engine (Haversine & Proximity Search)                |
|   • In-Memory Journey Store (`Map<string, Object>` Session Storage)               |
|   • Express Middleware: CORS v2.8.5, Morgan v1.10.0, Dotenv v16.4.5               |
+-----------------------------------------------------------------------------------+
                                         │
                    External Upstream Service Calls (HTTP/HTTPS)
                                         ▼
+-----------------------------------------------------------------------------------+
|                           GEOSPATIAL & MAPPING SERVICES                           |
|   • OpenStreetMap Standard Raster Tile Server (`tile.openstreetmap.org`)          |
|   • Project OSRM Foot Routing Engine (`router.projectosrm.org`)                   |
|   • OpenStreetMap Nominatim Geocoding Engine (`nominatim.openstreetmap.org`)      |
+-----------------------------------------------------------------------------------+
```

---

### 2. Frontend Technologies

#### 2.1 Core Programming Languages & Architecture
- **JavaScript (ECMAScript 2022+ / ES6+):** The entire user interface is constructed using vanilla JavaScript utilizing native browser ES modules (`<script type="module">`). There are **no heavyweight virtual DOM frameworks** (such as React, Angular, or Vue) in the active frontend. This results in instantaneous initial page paint, zero bundle compilation latency, and minimal CPU utilization during map panning and marker dragging.
- **HTML5 (Semantic Web):** Employs semantic elements (`<aside>`, `<main>`, `<nav>`, `<form>`, `<dialog>`) with custom ARIA attributes (`aria-label`, `aria-live="polite"`) to facilitate accessibility.
- **CSS3 (Custom Properties & Glassmorphism):** Structured around a centralized design system in `frontend/src/styles/style.css` and `frontend/src/styles/chat.css`. It features deep dark-mode aesthetic styling (`#0b0e17`, `#121826`), CSS custom properties (`--color-primary: #6366f1`, `--color-safe: #10b981`, `--color-danger: #ef4444`), glassmorphic panels (`backdrop-filter: blur(12px)`), flexbox grids, and mobile-first media query breakpoints (`@media (max-width: 480px)`).

#### 2.2 Map Rendering & Geospatial Canvas
- **Leaflet.js (v1.9.4):**
  - Loaded via CDN (`unpkg.com/leaflet@1.9.4/dist/leaflet.js` and `leaflet.css`).
  - Responsibilities: Map viewport management, tile coordinate projection, SVG polyline rendering for routes, circle markers for safety heatmaps and crowd clusters, interactive marker placement, and touch/drag event management.
  - Layer Groups Used: `policeLayer`, `lightingLayer`, `crowdLayer`, `highRiskLayer`, `routeLayer`.
  - Iconography: Employs custom `L.divIcon` instances integrating FontAwesome HTML tags, creating dynamic pulsing DOM markers.

#### 2.3 Browser Native APIs
- **Web Audio API (`window.AudioContext`):** Powers the hardware-free emergency siren in `SOSController.js`. It instantiates an oscillator node (`type = 'sawtooth'`) and gain node, continuously modulating pitch between 600 Hz and 1200 Hz at 150ms intervals. This ensures an ear-piercing siren plays without requiring audio asset downloads.
- **HTML5 Geolocation API (`navigator.geolocation`):** Captures high-accuracy GPS coordinates (`getCurrentPosition`) for the "Locate Me" button and emergency SOS beacon dispatch.
- **Web Storage API (`window.localStorage`):** Used for client-side persistence of emergency contacts (`safepath_contacts`), incident logs (`safepath_sos_history`), language preferences, and active journey checkpoints (`safepath_active_journey`).
- **Clipboard API (`navigator.clipboard.writeText`):** Automatically copies the live spectator journey tracking link to the user's system clipboard, with a fallback textarea selection mechanism.

#### 2.4 State Management
- **Segmented Native Observable Objects:** Located in `frontend/src/state/State.js`. State is decoupled into focused domain stores:
  - `AppState`: UI language preference, sidebar visibility, active navigation tab.
  - `MapState`: Leaflet instance references, marker handles, layer groups, coordinate pointers.
  - `RouteState`: Retrieved route objects, selected route ID, active safety zones.
  - `JourneyState`: Active tracking route, stepping index, interval timers, simulated walker marker.
  - `SOSState`: Siren audio contexts, countdown interval handles, mute states.

#### 2.5 Internationalization (i18n)
- **Custom Dictionary Engine:** Implemented in `frontend/src/i18n/i18n.js`.
- Maintains static JSON-like translation dictionaries across **5 regional Indian languages**:
  - `en`: English (Default)
  - `hi`: Hindi (हिन्दी)
  - `ta`: Tamil (தமிழ்)
  - `kn`: Kannada (ಕನ್ನಡ)
  - `te`: Telugu (తెలుగు)
- Features automated DOM element translation through `data-i18n` attribute scanning and programmatic lookups via `getTranslation(key)`.

#### 2.6 Build Tools & Development Server
- **Vite (v5.2.11 / v5.4.21):**
  - Serves as the frontend development server operating on `http://localhost:5173`.
  - Employs native ES module hot module replacement (HMR).
  - Configured with an automated HTTP reverse-proxy (`frontend/vite.config.js`) routing all `/api/v1` traffic to backend port `5000`.

---

### 3. Backend Technologies

#### 3.1 Runtime & Framework
- **Node.js (v18.0+):** Asynchronous event-driven JavaScript runtime executing server-side logic in ECMAScript Module (ESM) mode (`"type": "module"` in `package.json`).
- **Express.js (v4.19.2):** Lightweight web framework orchestrating the RESTful API pipeline, middleware chains, static asset hosting, and error boundaries.

#### 3.2 Backend Middleware
- **`cors` (v2.8.5):** Cross-Origin Resource Sharing middleware configured with dynamic origin reflection (`process.env.CORS_ORIGIN || '*'`) and whitelisted headers (`Content-Type`, `Authorization`).
- **`morgan` (v1.10.0):** HTTP request logger middleware operating in `'dev'` formatting mode, outputting concise, color-coded terminal logs for incoming API calls.
- **`dotenv` (v16.4.5):** Parses environment variables from `backend/.env` into `process.env`.
- **`express.json({ limit: '512kb' })` & `express.urlencoded({ extended: true })`:** Built-in body-parsing middleware restricting request payloads to 512 KB to prevent denial-of-service memory exhaustion.

#### 3.3 Custom Backend Middleware
- **`validator.js` (`backend/src/middleware/validator.js`):**
  - `validateQueryParams(params)`: Verifies query parameters are strictly present and non-empty (avoiding falsy evaluation bugs on `lat=0`).
  - `validateBodyParams(params)`: Verifies JSON request body fields exist and are non-empty.
- **`errorHandler.js` (`backend/src/middleware/errorHandler.js`):** Catches unhandled exceptions across route controllers and formats unified JSON error responses with HTTP status codes and timestamps.

#### 3.4 In-Memory Caching & Session Storage
- **`CacheService` (`backend/src/services/cacheService.js`):** A custom, lightweight cache implementation using a native JavaScript `Map`. Enforces Time-To-Live (TTL) expiration (5 minutes for routes, 1 hour for geocoding queries) and caps storage at 1000 items using a FIFO eviction strategy.
- **`sharingService.js` (`backend/src/services/sharingService.js`):** In-memory trip repository storing live spectator journey sessions keyed by randomized 6-character alphanumeric tokens (e.g., `TRK-M1OUXD`).

---

### 4. External APIs & Web Services

| External Service | Provider / Endpoint | Purpose in SafePath | Authentication | Cost / Quota Policy |
|---|---|---|---|---|
| **OpenStreetMap Standard Tile Service** | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Serves standard 256x256 raster map tiles for rendering geographic cartography in Leaflet. | None required | Free public service operated by OSM Foundation; subject to Tile Usage Policy. |
| **OSRM Foot Routing Engine** | `https://router.projectosrm.org/route/v1/foot/{coords}` | Computes walking geometries, distance matrices, and step-by-step coordinates. | None required | Free public demo server; rate-limited by IP. SafePath integrates an offline fallback generator if OSRM is unreachable. |
| **Nominatim Geocoding API** | `https://nominatim.openstreetmap.org/search` & `/reverse` | Translates textual address queries into coordinates and coordinates into street addresses. | None required (Requires `User-Agent` header) | Free open-source geocoder; restricted to 1 request/second by usage policy. SafePath enforces client debouncing (400ms) and backend caching (1 hr TTL). |

---

### 5. Dependency Inventory

#### Backend Dependencies (`backend/package.json`)
```json
{
  "name": "safepath-backend",
  "version": "1.0.0",
  "type": "module",
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "morgan": "^1.10.0"
  }
}
```

#### Frontend Dependencies (`frontend/package.json`)
```json
{
  "name": "safepath-frontend",
  "version": "1.0.0",
  "type": "module",
  "devDependencies": {
    "vite": "^5.2.11"
  }
}
```

#### Root Monorepo Scripts (`package.json`)
```json
{
  "name": "safepath-navigator",
  "version": "1.0.0",
  "scripts": {
    "install:all": "npm install --prefix backend && npm install --prefix frontend",
    "dev:backend": "npm run dev --prefix backend",
    "dev:frontend": "npm run dev --prefix frontend",
    "start": "node backend/src/server.js"
  }
}
```

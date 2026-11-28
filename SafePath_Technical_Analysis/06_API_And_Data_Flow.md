# SafePath – Personal Safety Route Navigation Platform
## Technical Documentation Report: 06 — API Specification & Data Flow Architecture

---

### 1. Internal Backend API Reference

All backend endpoints are served by the Node.js Express application listening on port `5000` (and proxied via `/api/v1` through the Vite dev server on port `5173`).

| HTTP Method | Endpoint | Controller Handler | Service Implementation | Purpose |
|---|---|---|---|---|
| **GET** | `/api/v1/health` | Inline in `api.js` | None (Direct Express Handler) | Server operational health & uptime verification |
| **GET** | `/api/v1/geocode/search` | `geocodeController.search` | `geocodeService.searchAddress` | Natural-language text address autocomplete |
| **GET** | `/api/v1/geocode/reverse` | `geocodeController.reverse` | `geocodeService.reverseGeocode` | Reverse coordinate geocoding to address text |
| **POST** | `/api/v1/routes` | `routingController.getRoutes` | `routingService.calculateRoutes` | Multi-alternative route calculation & safety scoring |
| **POST** | `/api/v1/safety/zones` | `safetyController.getSafetyZones` | `routingService.getSafetyDataForRoute` | Spatial safety features extraction along route path |
| **POST** | `/api/v1/journeys/share` | `sharingController.share` | `sharingService.registerSharedJourney` | Registers trip session and creates spectator URL |
| **GET** | `/api/v1/journeys/:id` | `sharingController.getJourney` | `sharingService.getSharedJourney` | Retrieves active shared journey for spectators |
| **POST** | `/api/v1/support` | Inline in `api.js` | `ChatController.js` (Client-side caller) | Customer support ticket submission |

---

### 2. Comprehensive Endpoint Contracts

#### 2.1 Server Health Endpoint
- **Method / Path:** `GET /api/v1/health` (also accessible via root redirect `GET /health`)
- **Query / Body Parameters:** None
- **Response Format (`application/json`):**
  ```json
  {
    "status": "success",
    "data": {
      "status": "healthy",
      "timestamp": "2026-11-15T18:00:00.000Z",
      "uptimeSeconds": 1420,
      "environment": "development"
    }
  }
  ```

---

#### 2.2 Geocoding Search Endpoint
- **Method / Path:** `GET /api/v1/geocode/search`
- **Query Parameters:**
  - `q` (string, required): Place or address search query (e.g., `q=Benz Circle Vijayawada` or `q=JNTU Kakinada`).
- **Validation:** Enforced by `validateQueryParams(['q'])` in `validator.js`. Empty or missing query returns HTTP 400.
- **External Dependency:** Queries Nominatim `/search` with `format=jsonv2`, `addressdetails=1`, `limit=10`.
- **Cache Policy:** 1-hour in-memory cache TTL.
- **Request Example:**
  ```http
  GET /api/v1/geocode/search?q=Benz+Circle+Vijayawada HTTP/1.1
  Host: localhost:5000
  ```
- **Response Example (`application/json`):**
  ```json
  {
    "status": "success",
    "data": [
      {
        "lat": "16.5062402",
        "lon": "80.6635201",
        "display_name": "Benz Circle, Vijayawada, Krishna, Andhra Pradesh, 520010, India",
        "type": "junction",
        "importance": 0.65,
        "place_id": 14285712
      }
    ]
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: `{"status": "error", "message": "Missing or invalid query parameter \"q\""}`
  - `429 Too Many Requests`: `{"status": "error", "message": "Geocoding service is temporarily rate-limited. Please wait a moment."}`
  - `504 Gateway Timeout`: `{"status": "error", "message": "Geocoding search timed out. The mapping service may be slow — please try again."}`

---

#### 2.3 Reverse Geocoding Endpoint
- **Method / Path:** `GET /api/v1/geocode/reverse`
- **Query Parameters:**
  - `lat` (number, required): Latitude coordinate (e.g., `16.5062`).
  - `lon` (number, required): Longitude coordinate (e.g., `80.6480`).
- **Validation:** Enforced by `validateQueryParams(['lat', 'lon'])`. Validates that parameters parse as valid finite numbers.
- **External Dependency:** Queries Nominatim `/reverse?lat={lat}&lon={lon}&format=jsonv2&zoom=16`.
- **Request Example:**
  ```http
  GET /api/v1/geocode/reverse?lat=16.5062&lon=80.6480 HTTP/1.1
  Host: localhost:5000
  ```
- **Response Example:**
  ```json
  {
    "status": "success",
    "data": {
      "display_name": "MG Road, Vijayawada Urban, Krishna District, Andhra Pradesh, 520002, India",
      "address": {
        "road": "MG Road",
        "city": "Vijayawada",
        "state": "Andhra Pradesh",
        "postcode": "520002",
        "country": "India"
      }
    }
  }
  ```

---

#### 2.4 Multi-Route Calculation Endpoint
- **Method / Path:** `POST /api/v1/routes`
- **Request Headers:** `Content-Type: application/json`
- **Request Body Parameters:**
  - `source` (array, required): `[lat, lng]` of starting location.
  - `destination` (array, required): `[lat, lng]` of destination.
- **Validation:** Verifies both arrays have length 2 and contain numeric values bounded within `[-90, 90]` and `[-180, 180]`.
- **Request Example:**
  ```json
  {
    "source": [16.5185, 80.6210],
    "destination": [16.5062, 80.6635]
  }
  ```
- **Response Example:**
  ```json
  {
    "status": "success",
    "data": [
      {
        "id": "route-0",
        "name": "Safest Route",
        "distance": 4820.4,
        "duration": 3480.2,
        "coordinates": [
          [16.5185, 80.6210],
          [16.5145, 80.6380],
          [16.5062, 80.6635]
        ],
        "safetyScore": 88,
        "breakdown": {
          "lighting": 90,
          "police": 85,
          "crowd": 88,
          "transit": 80,
          "traffic": 72
        }
      },
      {
        "id": "route-1",
        "name": "Balanced Route",
        "distance": 4210.1,
        "duration": 3040.5,
        "coordinates": [
          [16.5185, 80.6210],
          [16.5110, 80.6450],
          [16.5062, 80.6635]
        ],
        "safetyScore": 76,
        "breakdown": {
          "lighting": 74,
          "police": 65,
          "crowd": 78,
          "transit": 70,
          "traffic": 78
        }
      }
    ]
  }
  ```
- **Fallback Behavior:** If OSRM fails or times out, the backend automatically generates deterministic vector offset routes and returns an offline payload with HTTP 200.

---

#### 2.5 Safety Zones Extraction Endpoint
- **Method / Path:** `POST /api/v1/safety/zones`
- **Request Body Parameters:**
  - `coordinates` (array of `[lat, lng]` pairs, required): Polyline of the route.
- **Response Example:**
  ```json
  {
    "status": "success",
    "data": {
      "police": [
        {
          "id": "v_p1",
          "name": "Suryaraopet Police Station",
          "coords": [16.5115, 80.6385],
          "description": "AP Police Station - 24/7 emergency response"
        }
      ],
      "lighting": [
        {
          "id": "v_l1",
          "name": "MG Road Commercial Corridor",
          "coords": [16.5075, 80.6550],
          "description": "Main highway corridor with LED municipal lighting"
        }
      ],
      "transit": [
        {
          "id": "v_t1",
          "name": "Pandit Nehru Bus Station (PNBS)",
          "coords": [16.5098, 80.6185],
          "line": "APSRTC City and Intercity Services"
        }
      ],
      "crowd": [
        {
          "id": "v_c1",
          "name": "Benz Circle Junction",
          "coords": [16.5062, 80.6635],
          "radius": 150,
          "density": "High",
          "value": 92,
          "description": "Extremely busy crossing, high vehicle and pedestrian count."
        }
      ],
      "risk": [
        {
          "id": "v_r1",
          "name": "Rajiv Gandhi Park Back Alley (Quiet)",
          "coords": [16.5050, 80.6120],
          "radius": 65,
          "riskLevel": "Medium",
          "description": "Low lighting coverage and isolated path near railway lines."
        }
      ]
    }
  }
  ```

---

#### 2.6 Journey Share Registration Endpoint
- **Method / Path:** `POST /api/v1/journeys/share`
- **Request Body Parameters:**
  - `routeId` (string, required): ID of selected route (e.g., `route-0`).
  - `routes` (array, required): Array of full route objects.
- **Response Example:**
  ```json
  {
    "status": "success",
    "data": {
      "id": "TRK-M1OUXD",
      "url": "/spectator?tripId=TRK-M1OUXD&routeId=route-0"
    }
  }
  ```

---

#### 2.7 Spectator Journey Retrieval Endpoint
- **Method / Path:** `GET /api/v1/journeys/:id`
- **URL Parameters:** `id` (e.g., `TRK-M1OUXD`).
- **Response Example:**
  ```json
  {
    "status": "success",
    "data": {
      "id": "TRK-M1OUXD",
      "routeId": "route-0",
      "routes": [...],
      "createdAt": "2026-11-15T18:15:30.123Z"
    }
  }
  ```
- **Error Response (404 Not Found):**
  ```json
  {
    "status": "error",
    "message": "Journey with ID TRK-UNKNOWN not found"
  }
  ```

---

#### 2.8 Customer Support Ticket Submission Endpoint
- **Method / Path:** `POST /api/v1/support`
- **Request Body Parameters:**
  - `name` (string, required): Full name of the user.
  - `email` (string, required): Valid email address.
  - `subject` (string, required): Brief topic of inquiry.
  - `description` (string, required): Detailed problem description.
- **Validation:** Enforces non-empty strings and standard email regex validation (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`).
- **Response Example:**
  ```json
  {
    "status": "success",
    "data": {
      "ticketId": "SP-M1OUXD",
      "message": "Your support request has been received. We will respond within 24 hours."
    }
  }
  ```

---

### 3. Data Storage & Lifecycle Matrix

| Data Entity | Physical Storage Location | Creation Mechanism | Lifecycle & Expiration Policy | Privacy & Exposure Scope |
|---|---|---|---|---|
| **Emergency Contacts** | Browser `localStorage` (`safepath_contacts`) | User submission in Settings tab (`addContactForm`) | Persistent until explicit browser cache deletion or manual removal | Private to client device; never transmitted to server during navigation |
| **Incident History** | Browser `localStorage` (`safepath_sos_history`) | Automated write when SOS countdown completes (`triggerActiveSOS`) | Persistent across browser sessions; capped to recent alert list | Private to client device |
| **Active Journey State** | Browser `localStorage` (`safepath_active_journey`) | Written on `startJourney()`; updated every 3 steps | Cleared when journey reaches destination or user clicks "End Journey" | Private to client device; allows session recovery on reload |
| **Language Selection** | Browser memory / `AppState.currentLanguage` | User selection from dropdown selector (`#language-select`) | Defaults to `'en'`; persists for active session | Client runtime only |
| **Shared Journey Sessions** | Backend Node.js memory (`activeTrips` Map in `sharingService.js`) | `POST /api/v1/journeys/share` | In-memory; persists until Node server restarts | Publicly queryable by anyone possessing the unguessable 6-char `tripId` |
| **Geocode Cache** | Backend Node.js memory (`CacheService` Map) | Automatically cached on successful Nominatim queries | 1 hour TTL; FIFO eviction after 1000 entries | Server-side optimization |
| **Route Query Cache** | Backend Node.js memory (`CacheService` Map) | Automatically cached on successful OSRM calculations | 5 minutes TTL (30 seconds for offline fallback routes) | Server-side optimization |
| **Support Tickets** | Node.js console log / in-memory response | `POST /api/v1/support` | Logged to server terminal with timestamp; returns Ticket ID | Sent to backend over HTTP |

---

### 4. Data Flow Architecture Diagram

```mermaid
flowchart TD
    subgraph BrowserStorage ["Browser Client Storage (localStorage)"]
        Contacts["safepath_contacts\n[{ name, phone }]"]
        History["safepath_sos_history\n[{ date, coords, address, status }]"]
        ActiveJ["safepath_active_journey\n{ route, safetyData, currentCoordsIndex }"]
    end

    subgraph MemoryState ["Client JavaScript State (State.js)"]
        MS_Map["MapState (coords, markers, layers)"]
        MS_Route["RouteState (routes, selectedId, safetyData)"]
        MS_Journey["JourneyState (stepping index, timer)"]
        MS_SOS["SOSState (audioCtx, oscillators, intervals)"]
    end

    subgraph ServerMemory ["Backend Memory Maps"]
        SM_Cache["CacheService\nMap<hash, { value, expiry }>\n(Max 1000 items)"]
        SM_Trips["activeTrips\nMap<tripId, { id, routeId, routes, createdAt }>"]
    end

    MS_Map <--> ActiveJ
    MS_Route <--> ActiveJ
    MS_SOS --> Contacts
    MS_SOS --> History
    
    MS_Route -- "POST /api/v1/routes" --> SM_Cache
    MS_Journey -- "POST /api/v1/journeys/share" --> SM_Trips
    MS_Map -- "GET /api/v1/journeys/:id" --> SM_Trips
```

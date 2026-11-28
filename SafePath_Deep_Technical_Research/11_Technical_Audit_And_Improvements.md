# SafePath — Technical Audit & Improvements (`11_Technical_Audit_And_Improvements.md`)

An honest, code-verified technical audit of the SafePath project (`C:\Users\rites\Desktop\SF`), incorporating findings from backend, frontend, routing, and safety analyses.

---

## Severity Legend

- **P0 — Critical**: Safety, correctness, or core feature failures that mislead users or break primary functionality.
- **P1 — Important**: Significant functional, security, persistence, or architectural limitations.
- **P2 — Improvements**: Quality, validation, consistency, and maintainability enhancements.
- **P3 — Optional**: Nice-to-have polish, UX refinements, and future-proofing.

---

## Audit Summary Matrix

| Area | Severity | Current Reality in Code | Evidence |
| :--- | :---: | :--- | :--- |
| **Safety Data** | **P0** | Hardcoded for 7 AP cities; synthetic elsewhere | `backend/src/services/safetyService.js` L24–320 |
| **Three Routes** | **P0** | OSRM URL typo triggers straight-line fallback; sine-wave fake alt | `backend/src/config/config.js` L8, `routingService.js` L90–296 |
| **Cross-Buildings Routing** | **P0** | Straight-line fallback & `±0.0022°` sine-wave offset ignore roads | `backend/src/services/routingService.js` L95–102, L190–244 |
| **SOS SMS Dispatch** | **P0** | Simulated in DOM only; no SMS gateway or backend call | `frontend/src/main.js` L868–880 |
| **In-Memory Storage** | **P1** | `Map` for shared trips & cache; lost on server restart | `sharingService.js` L4, `cacheService.js` L5 |
| **Journey Sharing** | **P1** | One-time REST fetch + local 25-step simulation; no WebSocket/GPS | `JourneyController.js` L52–133, `ShareService.js` |
| **Scoring Accuracy** | **P1** | `coordHash` perturbations, derived traffic, start-city-only lookup | `safetyService.js` L222–227, L396–409 |
| **LocalStorage** | **P1** | Contacts, SOS logs, recents, active journey are device-local | `SOSController.js`, `GeocodingService.js`, `JourneyController.js` |
| **Nominatim Rate Limits** | **P1** | Has `User-Agent` & 1h cache, but no server-side 1 req/s queue | `geocodeService.js` L9–13, L61–66 |
| **CORS Lockdown** | **P1** | Wildcard `CORS_ORIGIN=*` by default | `server.js` L18–22, `.env` L4 |
| **Input Validation** | **P2** | Missing bounds/schema checks on `/safety/zones`, `/journeys/share` | `validator.js`, `safetyController.js`, `sharingController.js` |
| **Caching Strategy** | **P2** | FIFO eviction, no background expiry sweep, short fallback TTL | `cacheService.js`, `routingService.js`, `geocodeService.js` |

---

## Detailed Findings

### P0 — Critical Findings

#### 1. Safety Data Is Simulated / Static, Not Real-Time
- **Evidence**: `backend/src/services/safetyService.js` (`AP_CITIES_DATA` L24–195, `getSafetyDataForRoute` L216–320).
- **Details**:
  - Only 7 Andhra Pradesh cities (`vijayawada`, `visakhapatnam`, `kakinada`, `tirupati`, `guntur`, `nellore`, `kurnool`) have hardcoded coordinates for police stations, lighting corridors, transit hubs, crowd zones, and risk zones.
  - Outside a `0.08 deg²` squared-degree threshold from those 7 city centers (`getClosestAPCity` L197–213), `getSafetyDataForRoute()` fabricates 2 police posts, ~6 street lights, 2 transit stops, 3 crowd zones, and 1 high-risk zone at fixed offsets from `start`, `mid`, and `end` of the route.
  - There is **no** live crime feed, municipal lighting API, real-time crowd sensor, or police patrol API.
- **Improvement**: Integrate OpenStreetMap Overpass API for real `amenity=police`, `highway=street_lamp`/`lit=yes`, and `public_transport` nodes, or clearly label demo data in the UI.

#### 2. OSRM Base URL Typo Breaks Real Routing by Default
- **Evidence**: `backend/src/config/config.js` L8 (`'https://router.projectosrm.org'`), `backend/.env` L5, `backend/.env.example` L16.
- **Details**: The public OSRM server domain is `router.project-osrm.org` (with a hyphen). Because `projectosrm.org` fails DNS/network resolution, `fetch(url)` in `routingService.js` L42 throws, causing **every** route request to fall back to `getFallbackRoutes()` (L180–296).
- **Improvement**: Fix the URL to `https://router.project-osrm.org` in `config.js`, `.env`, and `.env.example`.

#### 3. "Three Routes" Are Not Genuinely Three Road-Network Alternatives
- **Evidence**: `backend/src/services/routingService.js` (`calculateRoutes` L72–75, `createSimulatedAlternative` L90–121, `getFallbackRoutes` L180–296).
- **Details**:
  - When OSRM fails (default due to URL typo), `getFallbackRoutes()` returns 3 synthetic routes: a 2-point straight line (`Fastest Route`), a 4-point offset polyline (`Safest Route`), and another 4-point offset polyline (`Alternative Route`).
  - Even when OSRM succeeds, `alternatives=true` frequently returns only 1 route for short/pedestrian trips. When `processedRoutes.length === 1`, `createSimulatedAlternative()` fabricates a 2nd route with a sine-wave coordinate shift and hardcoded penalties (`safetyScore - 10`, `lighting - 15`, `crowd - 20`), yielding only 2 routes instead of 3.
- **Improvement**: Request OSRM with `alternatives=3` or compute genuine alternative waypoints via OpenRouteService / GraphHopper / Valhalla with safety-weighted edge costs.

#### 4. Routes Cut Across Buildings, Houses, and Beaches
- **Evidence**: `backend/src/services/routingService.js` L95–102 (`createSimulatedAlternative`) and L190–244 (`getFallbackRoutes`).
- **Details**:
  - `getFallbackRoutes()` draws straight line segments between `[source, dest]` or arbitrary midpoints, ignoring all streets and buildings.
  - `createSimulatedAlternative()` shifts every intermediate OSRM vertex by `±0.0022 * sin(i/len * π)` (~240 meters), pushing the polyline off the road network directly across buildings, private property, and water bodies.
- **Improvement**: Never mathematically offset road geometry vertices; any alternative route must be snapped to or generated by a road-network routing engine.

#### 5. Emergency SOS Does Not Actually Send SMS or Alert Authorities
- **Evidence**: `frontend/src/main.js` (`triggerActiveSOS` L851–882), `frontend/src/sos/SOSController.js`.
- **Details**:
  - When the countdown reaches 0, `triggerActiveSOS()` plays a local Web Audio siren and writes `Alert SMS dispatched to <name> (<phone>)` to the DOM (`#sos-active-notified-list`).
  - No `fetch()` call is made to the backend, and no SMS gateway (Twilio, MSG91, etc.) or push notification service exists.
  - Additionally, the SOS button label says `"Press and Hold"` (`index.html` L190), but `main.js` L268 binds a standard `click` event with a **3-second** countdown (`startCountdown(3, ...)`), whereas `faqData.js` L120–125 claims a 2–3s hold and a **5-second** countdown.
- **Improvement**: Implement `POST /api/v1/sos` backed by an SMS/WhatsApp gateway (e.g., Twilio), implement actual `mousedown`/`touchstart` press-and-hold, and align UI/FAQ copy.

---

### P1 — Important Findings

#### 6. In-Memory Storage Loses All Shared Journeys and Caches on Restart
- **Evidence**: `backend/src/services/sharingService.js` L4 (`const activeTrips = new Map()`), `backend/src/services/cacheService.js` L5, `backend/src/routes/api.js` L45 (`/support` only `console.log`s tickets).
- **Details**: Restarting or redeploying the Node.js process wipes all `TRK-XXXXXX` shared journey links (spectators get `404`), all cached routes/geocodes, and all support tickets.
- **Improvement**: Persist shared journeys and support tickets in a database (e.g., SQLite/PostgreSQL/Redis) with TTLs.

#### 7. Live Journey Sharing Has No Real-Time Position Streaming (No WebSocket or Polling)
- **Evidence**: `frontend/src/services/ShareService.js`, `frontend/src/main.js` L620–661, `frontend/src/tracking/JourneyController.js` L52–133.
- **Details**:
  - `POST /api/v1/journeys/share` saves a static snapshot of `routeId` and `routes`.
  - The spectator opens `/spectator?tripId=...&routeId=...`, fetches that static snapshot once via `GET /api/v1/journeys/:id`, and runs `JourneyController.start()` — which animates a **local 25-step linear interpolation** over 5 minutes (`300000 / coordinates.length` ms per step).
  - The spectator's screen does not reflect the sharer's real GPS location or whether the sharer clicked "End Journey" (note: `endJourneyTracking()` in `main.js` L790 never notifies the backend).
- **Improvement**: Add WebSockets (e.g., `socket.io` or `ws`) or `POST /api/v1/journeys/:id/location` + `DELETE /api/v1/journeys/:id` with spectator polling.

#### 8. Safety Scoring Formula Uses Arbitrary Perturbations and Derived Traffic
- **Evidence**: `backend/src/services/safetyService.js` L222–227, L323–421.
- **Details**:
  - `coordHash` (`L396–405`) adds pseudo-random offsets (`[-8..+7]` lighting, `[-5..+5]` police, `[-6..+6]` transit, `[-7..+7]` crowd, `[-4..+4]` traffic) based on endpoint coordinates.
  - `trafficScore` (`L405`) is computed as `90 - (crowdScore * 0.15) + perturbation` — there is no traffic data source.
  - `getSafetyDataForRoute(routeCoords)` only checks `routeCoords[0]` (`start`) in `getClosestAPCity()`, ignoring routes that cross city boundaries.
  - `RouteController.findRoutes()` (`RouteController.js` L16) only fetches safety zones for `routes[0].coordinates`.
  - Default `activeCrowdValue` is `50` (`L367`), which maps to `coordCrowdScore = 85` (`L380–381`) even when the point is outside every crowd zone.

#### 9. LocalStorage Data Is Isolated to a Single Browser/Device
- **Evidence**: `SOSController.js` (`safepath_contacts`, `safepath_sos_logs`), `GeocodingService.js` (`safepath_recent_searches`), `JourneyController.js` (`safepath_active_journey`).
- **Details**: No user accounts or server sync exist; clearing browser storage deletes emergency contacts and incident logs.

#### 10. Nominatim Rate Limit Compliance Lacks Server-Side Throttling
- **Evidence**: `backend/src/services/geocodeService.js` L9–13, L61–66; `frontend/src/main.js` L174, L193.
- **Details**: While `geocodeService.js` sends a custom `User-Agent` and caches for 1 hour, and the frontend debounces typing by 400ms, Nominatim's public policy enforces **≤ 1 request/second** per application. Multiple concurrent users or rapid map clicks (`reverseGeocode`) can exceed 1 req/s and trigger `429`. There is no server-side request queue/rate-limiter.

#### 11. CORS Is Wildcard (`*`) by Default
- **Evidence**: `backend/src/server.js` L18–22 (`origin: process.env.CORS_ORIGIN || '*'`), `backend/.env` L4 (`CORS_ORIGIN=*`).
- **Details**: Any external origin can call `/api/v1/*` endpoints, allowing third-party sites to abuse SafePath's Nominatim/OSRM proxy.
- **Improvement**: Restrict `CORS_ORIGIN` to `config.clientUrl` (e.g., `http://localhost:5173`) in production and add `express-rate-limit`.

---

### P2 — Improvements

1. **Missing & Incomplete Input Validation**:
   - `POST /api/v1/safety/zones` (`api.js` L31) has no `validateBodyParams(['coordinates'])` middleware, and `safetyController.js` L7 does not validate that `coordinates` is non-empty or contains valid `[lat, lng]` number pairs.
   - `POST /api/v1/journeys/share` (`sharingController.js` L5) does not validate `routes` structure or array length.
   - `POST /api/v1/support` (`api.js` L38) lacks server-side length limits on `name`, `subject`, `description`.
2. **Cache Management**:
   - `cacheService.js` uses FIFO eviction (`this.cache.keys().next().value`) instead of LRU and never purges expired keys unless requested via `get()`.
   - `GeocodingService.js` duplicates a 5-minute in-memory cache on the frontend.
3. **UI Threshold & Layer Inconsistencies**:
   - `main.js` `getScoreColor()` (L595) uses `> 75` / `> 45`, whereas `RouteCardComponent.js` (L16–17) and `displaySafetyBreakdown()` (L567–573) use `< 50` / `< 80`.
   - `LayerManager.js` L70 bundles `transit` markers into `lightingLayer` instead of a dedicated layer, and `highRiskLayer` has no toggle in Settings.
4. **XSS Hardening**:
   - `ChatWidget.js` L289, `LayerManager.js`, `RouteCardComponent.js`, and `main.js` `addAlertToFeed()` (L785) use `innerHTML` with interpolated strings. Use `textContent` or an HTML escaping helper consistently.

---

### P3 — Optional

1. **FAQ Documentation Drift (`faqData.js`)**:
   - Claims 3 languages (actual: 5 in `i18n.js` & `index.html`: `en`, `hi`, `ta`, `kn`, `te`).
   - Claims 5-second SOS countdown (actual: 3 seconds in `main.js` L835).
   - Refers to `"SafeRoute"` instead of `"SafePath"` in several answers (`L76`, `L108`).
2. **Missing Verification Script**: `backend/verify.ps1` referenced in project docs does not exist on disk.
3. **Unit & Integration Tests**: Neither `frontend/package.json` nor `backend/package.json` includes a test runner (e.g., Vitest/Jest/Supertest).

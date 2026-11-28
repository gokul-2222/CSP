# SafePath — Flowcharts & Data Flows (`10_Flowcharts_And_Data_Flows.md`)

All flowcharts and data flows in this document are derived directly from the SafePath source code in `C:\Users\rites\Desktop\SF`.

---

## 1. Application Startup Sequence

**Source files:**
- `frontend/index.html` (L414–417)
- `frontend/src/main.js` (`DOMContentLoaded` L35–87, `initializeDOM` L90–134, `setupEventHandlers` L137–333)
- `frontend/src/sos/SOSController.js` (`initContacts` L5–38)
- `frontend/src/map/MapManager.js` (`init` L5–39)
- `frontend/src/chat/ChatWidget.js` (`mount` L27–31)
- `frontend/src/i18n/i18n.js` (`translatePage`)

```mermaid
flowchart TD
    A["Browser loads frontend/index.html"] --> B["Load Leaflet 1.9.4 JS & CSS, FontAwesome, Google Fonts"]
    B --> C["Load ES Module: /src/main.js"]
    C --> D["DOMContentLoaded event fires (main.js:35)"]
    D --> E["1. initializeDOM() — cache all sidebar, map, SOS, tracking, toast DOM refs"]
    E --> F["2. SOSController.initContacts() — seed/validate 'safepath_contacts' in localStorage"]
    F --> G["renderContactsList() & renderSOSHistoryList()"]
    G --> H["3. MapManager.init(handleMapClick) — L.map('map') at DEFAULT_CENTER [16.5062, 80.6480], zoom 14, OSM tiles, 5 LayerGroups"]
    H --> I["4. MarkerManager.registerMarkerMovedCallback(handleMarkerDragged)"]
    I --> J["5. setupEventHandlers() — tabs, sidebar toggle, search debounces, locate, pick, find/clear routes, SOS, contacts, journey, layer toggles"]
    J --> K["6. mountChat() — inject #sp-chat-root FAB & dialog into document.body"]
    K --> L["7. Bind #language-select 'change' & call translatePage('en')"]
    L --> M["8. checkUrlParameters() — inspect ?tripId=...&routeId=..."]
    M --> N{"tripId present?"}
    N -- Yes --> O["ShareService.getSharedJourney(tripId) -> load routes, safety zones, start spectator tracking"]
    N -- No --> P["9. checkActiveJourneyToResume() — check localStorage 'safepath_active_journey'"]
    P --> Q{"Saved journey valid?"}
    Q -- Yes --> R["Restore route, markers, safety layers, switch to tracking-tab, resume JourneyController.start()"]
    Q -- No --> S["App ready in Find Route tab"]
```

---

## 2. Address Search + Geocoding (Nominatim Debounce Flow)

**Source files:**
- `frontend/src/main.js` (L164–208, `fetchGeocoding` L381–424, `selectLocation` L452–470)
- `frontend/src/services/GeocodingService.js` (`search` L32–50, `saveRecentSearch` L77–90)
- `backend/src/routes/api.js` (L24)
- `backend/src/middleware/validator.js` (`validateQueryParams` L7–20)
- `backend/src/controllers/geocodeController.js` (`search` L3–25)
- `backend/src/services/geocodeService.js` (`searchAddress` L20–112)

```mermaid
flowchart TD
    A["User types in #source-input or #dest-input"] --> B["'input' event listener (main.js:166, 185)"]
    B --> C["clearTimeout(sourceTimeout / destTimeout)"]
    C --> D{"query.trim().length < 2?"}
    D -- Yes --> E["hideSuggestions() — hide dropdown"]
    D -- No --> F["showLoadingInSuggestions() — spinner 'Searching...'"]
    F --> G["setTimeout(..., 400ms) debounce"]
    G --> H["fetchGeocoding(query, target)"]
    H --> I["GeocodingService.search(query)"]
    I --> J{"Frontend _queryCache hit? (5 min TTL, max 200)"}
    J -- Yes --> K["Return cached array"]
    J -- No --> L["GET /api/v1/geocode/search?q=... (8s AbortSignal timeout)"]
    L --> M["Backend: validateQueryParams(['q']) -> geocodeController.search()"]
    M --> N["geocodeService.searchAddress(q)"]
    N --> O{"Backend cacheService hit? (1 hr TTL, max 1000)"}
    O -- Yes --> P["Return cached Nominatim results"]
    O -- No --> Q["Fetch Nominatim /search?q=...&format=jsonv2&limit=10&addressdetails=1&accept-language=en (10s AbortController)"]
    Q --> R{"HTTP status?"}
    R -- "429" --> S["Throw 429 rate-limit error"]
    R -- "!ok / timeout" --> T["Throw 502/503/504 error -> UI shows 'Search unavailable'"]
    R -- "200 OK" --> U["Normalize {lat, lon, display_name, type, importance, place_id}, cache 1 hr, return"]
    U --> V["Frontend: deduplicate by display_name, slice(0, 8), render .suggestion-item list"]
    K --> V
    V --> W["User clicks suggestion"]
    W --> X["selectLocation(coords, display_name, target) -> update MapState, MarkerManager, MapManager.recenter(15)"]
    X --> Y["GeocodingService.saveRecentSearch() -> store up to 8 items in localStorage 'safepath_recent_searches'"]
```

---

## 3. Route Generation (Click to Map Render — Full Pipeline)

**Source files:**
- `frontend/src/main.js` (`calculateAndDisplayRoutes` L508–540, `selectRoute` L546–552, `displaySafetyBreakdown` L554–593)
- `frontend/src/routing/RouteController.js` (`findRoutes` L7–34)
- `frontend/src/services/RoutingService.js` (`getRoutes` L2–13, `getSafetyZones` L15–26)
- `backend/src/routes/api.js` (L28, L31)
- `backend/src/controllers/routingController.js` (`getRoutes` L3–44)
- `backend/src/services/routingService.js` (`calculateRoutes` L8–88)
- `frontend/src/map/LayerManager.js` (`populateSafetyLayers` L20–104)
- `frontend/src/routing/RouteRenderer.js` (`drawRoutes` L4–32)
- `frontend/src/components/RouteCardComponent.js` (`render` L4–43)

```mermaid
flowchart TD
    A["User clicks #btn-find-routes"] --> B["calculateAndDisplayRoutes() (main.js:508)"]
    B --> C{"MapState.sourceCoords && destCoords set?"}
    C -- No --> D["ToastComponent.show('Error: Set both start and destination points.')"]
    C -- Yes --> E["Disable button, show spinner, call RouteController.findRoutes()"]
    E --> F["RoutingService.getRoutes(source, destination) -> POST /api/v1/routes"]
    F --> G["Backend: validateBodyParams(['source','destination']) -> routingController.getRoutes()"]
    G --> H["routingService.calculateRoutes(sourceCoords, destCoords)"]
    H --> I{"Backend cacheService hit? (5 min TTL)"}
    I -- Yes --> J["Return cached ordered routes"]
    I -- No --> K["Fetch OSRM: {osrmBaseUrl}/route/v1/foot/{sLng},{sLat};{dLng},{dLat}?geometries=geojson&overview=full&alternatives=true (6s timeout)"]
    K --> L{"OSRM succeeded & routes.length > 0?"}
    L -- No --> M["Catch -> getFallbackRoutes(source, dest) (3 synthetic straight/4-pt routes), cache 30s"]
    L -- Yes --> N["Convert [lng,lat] -> [lat,lng]; getSafetyDataForRoute(primaryCoords)"]
    N --> O["evaluateRouteSafety(coords, safetyData) for each OSRM route"]
    O --> P{"processedRoutes.length === 1?"}
    P -- Yes --> Q["createSimulatedAlternative() — sine-wave offset ±0.0022 deg"]
    P -- No --> R["Keep OSRM routes"]
    Q --> S["orderRoutes() -> Safest, Fastest, Alternative; cache 5 min"]
    R --> S
    M --> T["Frontend receives routes[] -> RouteState.routes = routes"]
    J --> T
    S --> T
    T --> U["RoutingService.getSafetyZones(routes[0].coordinates) -> POST /api/v1/safety/zones"]
    U --> V["LayerManager.populateSafetyLayers(safetyData) -> police, lighting+transit, crowd, risk"]
    V --> W["RouteRenderer.drawRoutes(routes, routes[0].id, selectRoute) + MapState.mapInstance.fitBounds()"]
    W --> X["displaySafetyBreakdown(routes[0]) & RouteCardComponent.render(routes)"]
```

---

## 4. Safety Data Collection and Scoring

**Source files:**
- `backend/src/services/safetyService.js` (`getClosestAPCity` L197–213, `getSafetyDataForRoute` L216–320, `evaluateRouteSafety` L323–421)

```mermaid
flowchart TD
    A["getSafetyDataForRoute(routeCoords)"] --> B{"routeCoords valid (>= 2 pts)?"}
    B -- No --> C["Return AP_CITIES_DATA.vijayawada"]
    B -- Yes --> D["getClosestAPCity(start[0], start[1]) across 7 AP cities"]
    D --> E{"minDistanceSq < 0.08 deg²?"}
    E -- Yes --> F["Return static AP_CITIES_DATA[city] (Vijayawada, Visakhapatnam, Kakinada, Tirupati, Guntur, Nellore, Kurnool)"]
    E -- No --> G["Generate synthetic relative fixtures: 2 police, 6 lighting, 2 transit, 3 crowd zones, 1 high-risk zone"]
    F --> H["evaluateRouteSafety(coordinates, safetyData)"]
    G --> H
    H --> I["Sample up to ~15 points: sampleRate = max(1, floor(len / 15))"]
    I --> J["For each sampled coord:"]
    J --> K["Police: minDist < 200m (+1.0) | < 450m (+0.5)"]
    J --> L["Lighting: minDist < 120m (+1.0) | < 250m (+0.4)"]
    J --> M["Transit: minDist < 200m (+1.0) | < 400m (+0.4)"]
    J --> N["Crowd: default 50; if inside zone.radius use zone.value -> score 15 (<35), 50 (<50), 85 (50-74), 95 (>=75)"]
    J --> O["Risk: if inside zone.radius -> highRiskPenalty += 30"]
    K & L & M & N & O --> P["Compute deterministic coordHash from start+end lat/lng sums"]
    P --> Q["Apply hash-based perturbations to lighting, police, transit, crowd, traffic scores"]
    Q --> R["baseScore = 0.35*lighting + 0.25*crowd + 0.20*police + 0.10*transit + 0.10*traffic"]
    R --> S["finalScore = clamp(round(baseScore - highRiskPenalty), 10, 99)"]
    S --> T["Return { score: finalScore, breakdown: { lighting, police, crowd, transit, traffic } }"]
```

---

## 5. Route Ranking and Display

**Source files:**
- `backend/src/services/routingService.js` (`orderRoutes` L123–170)
- `frontend/src/components/RouteCardComponent.js` (`render` L4–43)
- `frontend/src/main.js` (`displaySafetyBreakdown` L554–593, `getScoreColor` L595–599)
- `frontend/src/routing/RouteRenderer.js` (`drawRoutes` L4–32)

```mermaid
flowchart TD
    A["orderRoutes(routes) in routingService.js"] --> B["Find route with highest safetyScore -> index safestIndex"]
    B --> C["safestRoute.name = 'Safest Route', color = 'var(--color-safe)'"]
    C --> D["Filter remaining routes (idx !== safestIndex)"]
    D --> E{"remaining.length > 0?"}
    E -- Yes --> F["Find route with lowest duration -> fastestRoute"]
    F --> G["fastestRoute.name = 'Fastest Route', color = 'var(--color-primary)'"]
    G --> H["Any other remaining route -> name = 'Alternative Route', color = 'var(--text-muted)'"]
    E -- No --> I["ordered = [safestRoute]"]
    H --> J["ordered = [safestRoute, fastestRoute, ...others]"]
    I --> K["Frontend: RouteCardComponent.render()"]
    J --> K
    K --> L["For each route: format walking time, vehicle time (duration / 5.5), distKm"]
    L --> M["Badge class: <50 badge-danger | <80 badge-caution | >=80 badge-safe"]
    M --> N["displaySafetyBreakdown(selectedRoute) -> set #analysis-safety-level pill & 5 factor bars"]
    N --> O["RouteRenderer.drawRoutes(): selected weight=6 opacity=0.9 route.color; unselected weight=4 opacity=0.45 #64748b"]
```

---

## 6. SOS Countdown Activation

**Source files:**
- `frontend/src/main.js` (`activateSOSOverlay` L831–843, `deactivateSOSCountdown` L845–849, `triggerActiveSOS` L851–882, `stopSOSMode` L884–889)
- `frontend/src/sos/SOSController.js` (`startCountdown` L58–74, `cancelCountdown` L76–81, `logSOSAlert` L146–157)

```mermaid
flowchart TD
    A["User clicks #btn-sos-trigger (SOS tab) or #btn-quick-sos (map FAB)"] --> B["activateSOSOverlay() (main.js:831)"]
    B --> C["Show #sos-overlay fullscreen modal"]
    C --> D["SOSController.startCountdown(3, onTick, onComplete)"]
    D --> E["timeLeft = 3; update #sos-countdown-timer; playCountdownBeep(440Hz, 0.1s)"]
    E --> F["1000ms setInterval: timeLeft--"]
    F --> G{"User clicked #btn-cancel-sos?"}
    G -- Yes --> H["deactivateSOSCountdown() -> clearInterval, hide #sos-overlay, toast 'SOS alert cancelled.'"]
    G -- No --> I{"timeLeft <= 0?"}
    I -- No --> J["playCountdownBeep(440Hz, 0.1s) -> continue countdown"]
    J --> F
    I -- Yes --> K["clearInterval -> triggerActiveSOS()"]
    K --> L["Hide #sos-overlay, show #sos-active-overlay (display: flex)"]
    L --> M["SOSController.startEmergencySiren()"]
    M --> N["Display coordinates in #sos-active-coords (MapState.sourceCoords || currentLocation || [16.5062, 80.6480])"]
    N --> O["Render localStorage contacts in #sos-active-notified-list as simulated 'Alert SMS dispatched'"]
    O --> P["SOSController.logSOSAlert() -> prepend to 'safepath_sos_logs' (max 10) in localStorage"]
    P --> Q["Toast: 'CRITICAL: SOS BEACON ACTIVATED'"]
    Q --> R["User clicks #btn-stop-sos -> stopSOSMode() -> stopEmergencySiren(), hide overlay, refresh history"]
```

---

## 7. Emergency Siren Synthesis (Web Audio API)

**Source files:**
- `frontend/src/sos/SOSController.js` (`startEmergencySiren` L83–116, `stopEmergencySiren` L118–134, `toggleSirenMute` L136–144)

```mermaid
flowchart TD
    A["SOSController.startEmergencySiren()"] --> B{"SOSState.isSirenMuted === true?"}
    B -- Yes --> C["Return immediately (no audio)"]
    B -- No --> D{"SOSState.audioCtx exists?"}
    D -- No --> E["new (window.AudioContext || window.webkitAudioContext)()"]
    D -- Yes --> F{"audioCtx.state === 'suspended'?"}
    E --> F
    F -- Yes --> G["audioCtx.resume()"]
    F -- No --> H["Create GainNode: gain 0 -> linearRampToValueAtTime(0.5, +0.1s)"]
    G --> H
    H --> I["gainNode.connect(audioCtx.destination)"]
    I --> J["Create OscillatorNode: type = 'sawtooth', initial freq = 700 Hz"]
    J --> K["oscillator.connect(gainNode) -> oscillator.start()"]
    K --> L["Start 400ms setInterval (SOSState.sirenInterval)"]
    L --> M["Toggle boolean: targetFreq = toggle ? 650 : 1050"]
    M --> N["oscillator.frequency.linearRampToValueAtTime(targetFreq, currentTime + 0.35s)"]
    N --> L
    O["User clicks #btn-mute-siren"] --> P["toggleSirenMute() -> flip isSirenMuted"]
    P --> Q{"Muted?"}
    Q -- Yes --> R["stopEmergencySiren() -> clearInterval, oscillator.stop() & disconnect, gainNode.disconnect"]
    Q -- No --> A
```

---

## 8. Live Journey Sharing

**Source files:**
- `frontend/src/main.js` (`shareLiveJourneyLink` L798–828, `checkUrlParameters` L620–661, `initiateJourneyTracking` L719–749)
- `frontend/src/services/ShareService.js` (`shareJourney` L2–13, `getSharedJourney` L15–20)
- `backend/src/controllers/sharingController.js` (`share` L3–23, `getJourney` L25–39)
- `backend/src/services/sharingService.js` (`registerSharedJourney` L6–20, `getSharedJourney` L22–25)
- `frontend/src/tracking/JourneyController.js` (`start` L52–133, `stop` L135–149, `checkProximityMilestones` L151–181)

```mermaid
flowchart TD
    subgraph Sharer["Sharer Browser"]
        A1["User calculates route & clicks #btn-share-link"] --> A2["shareLiveJourneyLink() (main.js:798)"]
        A2 --> A3["ShareService.shareJourney(selectedRouteId, RouteState.routes)"]
        A3 --> A4["POST /api/v1/journeys/share"]
    end

    subgraph Backend["Express Backend (In-Memory)"]
        A4 --> B1["sharingController.share() -> sharingService.registerSharedJourney()"]
        B1 --> B2["Generate ID 'TRK-' + 6 random alphanumeric chars"]
        B2 --> B3["Store { id, routeId, routes, createdAt } in activeTrips Map"]
        B3 --> B4["Return { id, url: '/spectator?tripId=...&routeId=...' }"]
    end

    A4 --> B1
    B4 --> A5["Copy window.location.origin + url to clipboard"]

    subgraph Spectator["Spectator Browser"]
        C1["Spectator opens /spectator?tripId=TRK-...&routeId=..."] --> C2["Server serves frontend/index.html (server.js:45)"]
        C2 --> C3["checkUrlParameters() (main.js:620)"]
        C3 --> C4["ShareService.getSharedJourney(tripId) -> GET /api/v1/journeys/:id"]
        C4 --> C5{"Found in activeTrips Map?"}
        C5 -- No --> C6["404 -> Toast 'Error fetching shared journey. Loading demo...'"]
        C5 -- Yes --> C7["Load routes, set markers, fetch safety zones, select targetRoute"]
        C7 --> C8["initiateJourneyTracking() -> JourneyController.start()"]
        C8 --> C9["Local 25-step interpolation simulation along route (NO live GPS stream / WebSocket)"]
    end
```

---

## 9. FAQ Chatbot Navigation (3 Levels)

**Source files:**
- `frontend/src/chat/ChatWidget.js` (L1–360)
- `frontend/src/chat/faqData.js` (L1–176)
- `frontend/src/chat/ChatController.js` (`submitSupportRequest` L17–57)
- `backend/src/routes/api.js` (L38–53)

```mermaid
flowchart TD
    A["mountChat() injects #sp-chat-fab & #sp-chat-window"] --> B["User clicks #sp-chat-fab -> toggleChat()"]
    B --> C["Level 1: goToMenu() — render 5 categories from FAQ_CATEGORIES + 'Contact Customer Support' link"]
    C --> D{"User action?"}
    D -- "Click Category" --> E["Level 2: goToSubquestions(category) — render 5 subquestions + Back & Home buttons"]
    E --> F{"User action?"}
    F -- "Click Subquestion" --> G["Level 3: showAnswer(category, q) — push Q & formatted A bubbles to chatHistory, render #sp-chat-messages"]
    G --> H["Render Back to Category, Main Menu, and Support buttons"]
    F -- "Back" --> C
    H -- "Back to Category" --> E
    H -- "Main Menu / Home" --> C
    D -- "Contact Customer Support" --> I["Support View: goToSupport() — render Name, Email, Subject, Description form"]
    F -- "Contact Customer Support" --> I
    H -- "Contact Customer Support" --> I
    I --> J["Submit -> onSupportSubmit() -> ChatController.submitSupportRequest()"]
    J --> K{"Client validation passes?"}
    K -- No --> L["Display #sp-form-error"]
    K -- Yes --> M["POST /api/v1/support -> backend validates & logs to console.log -> returns SP-XXXXXX ticketId"]
    M --> N["Display #sp-form-success with ticketId & clear form"]
```

---

## 10. Language Switching

**Source files:**
- `frontend/index.html` (`#language-select` L37–43, `[data-i18n]` attributes)
- `frontend/src/main.js` (L59–77, L80)
- `frontend/src/i18n/i18n.js` (`translations`, `translatePage`, `getTranslation`, `getCurrentLanguage`)

```mermaid
flowchart TD
    A["User changes #language-select dropdown (en | hi | ta | kn | te)"] --> B["'change' event listener in main.js:61"]
    B --> C["translatePage(lang) in i18n.js"]
    C --> D["Update AppState.currentLanguage = lang"]
    D --> E["Query all [data-i18n] elements in DOM"]
    E --> F["For INPUT/TEXTAREA: set placeholder = translations[lang][key]"]
    F --> G["For other elements: set textContent (or innerText) = translations[lang][key]"]
    G --> H{"RouteState.routes.length > 0?"}
    H -- Yes --> I["renderRouteCards(RouteState.routes) & displaySafetyBreakdown(activeRoute) with localized labels"]
    H -- No --> J["Skip route re-render"]
    I --> K["renderContactsList() & renderSOSHistoryList()"]
    J --> K
    K --> L["ToastComponent.show(localized 'Language changed.' message)"]
```

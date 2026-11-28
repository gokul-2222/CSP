# SafePath – Personal Safety Route Navigation Platform
## Technical Documentation Report: 03 — Complete System Architecture & Workflows

---

### 1. Overall System Architecture

SafePath is architected around a client-server paradigm comprising three distinct layers:
1. **Client Presentation Tier:** A mobile-first, single-page application (SPA) executing in modern web browsers. It coordinates map rendering, state synchronization, audio synthesis, and user interactions.
2. **API Gateway & Business Logic Tier:** A Node.js and Express backend acting as a secure intermediary. It implements parameter validation, response caching, routing fallback heuristics, and the 5-factor safety scoring engine.
3. **Upstream Geospatial Tier:** External open-source mapping services (OpenStreetMap, Project OSRM, and Nominatim) providing base map tiles, topological routing graphs, and reverse-geocoding datasets.

```mermaid
flowchart TD
    subgraph ClientTier ["Client Presentation Tier (Browser - Port 5173 / Production Port)"]
        UI["Main User Interface (index.html)"]
        MM["MapManager (Leaflet.js)"]
        RC["RouteController & RouteRenderer"]
        JC["JourneyController (Live Tracking)"]
        SC["SOSController (Web Audio Siren)"]
        CW["ChatWidget (Hierarchical FAQ)"]
        State["State Store (AppState, MapState, RouteState, etc.)"]
        Storage["Browser localStorage (Contacts, Logs, Session)"]
        Audio["Web Audio API (OscillatorNode)"]
        
        UI --> MM
        UI --> RC
        UI --> JC
        UI --> SC
        UI --> CW
        MM <--> State
        RC <--> State
        JC <--> State
        SC <--> State
        SC --> Audio
        SC <--> Storage
        JC <--> Storage
    end

    subgraph GatewayTier ["Backend Application Tier (Node.js Express - Port 5000)"]
        Server["Express Server (server.js)"]
        Router["API Router (/api/v1 - routes/api.js)"]
        Val["Validation Middleware (validator.js)"]
        Err["Error Handling Middleware (errorHandler.js)"]
        Cache["In-Memory Cache (cacheService.js)"]
        
        GC["Geocode Controller & Service"]
        RTC["Routing Controller & Service"]
        SFC["Safety Controller & Engine (safetyService.js)"]
        SHC["Sharing Controller & Store (sharingService.js)"]
        
        Server --> Router
        Router --> Val
        Val --> GC
        Val --> RTC
        Val --> SFC
        Val --> SHC
        Router --> Err
        
        GC <--> Cache
        RTC <--> Cache
        RTC --> SFC
    end

    subgraph ExternalTier ["External Geospatial & Infrastructure Services"]
        OSM["OpenStreetMap Raster Tiles (tile.openstreetmap.org)"]
        OSRM["Project OSRM Foot Engine (router.projectosrm.org)"]
        NOM["Nominatim Geocoder (nominatim.openstreetmap.org)"]
    end

    MM -- "Fetches PNG Map Tiles" --> OSM
    UI -- "Vite Proxy (/api/v1) / Direct REST" --> Server
    GC -- "Search & Reverse Geocode (HTTP)" --> NOM
    RTC -- "Foot Route Request (HTTP)" --> OSRM
```

---

### 2. Frontend Component Architecture

The frontend is organized into modular JavaScript subsystems operating over centralized, observable state objects. Components interact through event listeners and callbacks, preventing circular dependencies.

```mermaid
classDiagram
    class State {
        +AppState appState
        +MapState mapState
        +RouteState routeState
        +JourneyState journeyState
        +SOSState sosState
    }

    class MapManager {
        +init(onClickCallback)
        +recenter(coords, zoom)
        +setTileStyle(styleName)
    }

    class MarkerManager {
        +setSource(latlng, label)
        +setDestination(latlng, label)
        +updatePopup(type, label)
        +clearSearchMarkers()
        +registerMarkerMovedCallback(cb)
    }

    class LayerManager {
        +toggleLayer(layerName, visible)
        +populateSafetyLayers(safetyData)
    }

    class RouteController {
        +findRoutes(source, destination)
        +selectRoute(routeId)
        +reset()
    }

    class RouteRenderer {
        +drawRoutes(routes, selectedId, onClickCb)
        +clearRoutes()
    }

    class JourneyController {
        +start(route, safetyData, onProgress, onAlert, onFinished)
        +stop()
    }

    class SOSController {
        +initContacts()
        +getContacts()
        +addContact(name, phone)
        +removeContact(index)
        +startCountdown(duration, onTick, onComplete)
        +cancelCountdown()
        +startEmergencySiren()
        +stopEmergencySiren()
        +logSOSAlert(coords, address)
    }

    class ChatWidget {
        +mount()
        -goToMenu()
        -goToSubquestions(category)
        -showAnswer(category, question)
        -goToSupport()
    }

    State <.. MapManager
    State <.. MarkerManager
    State <.. LayerManager
    State <.. RouteController
    State <.. JourneyController
    State <.. SOSController
    RouteController --> RouteRenderer
    RouteController --> LayerManager
```

---

### 3. Backend Architecture & Route Mapping

The Express backend acts as an API Gateway and computational engine. It exposes 8 REST endpoints prefixed under `/api/v1`.

```mermaid
flowchart LR
    subgraph Client ["Client Browser"]
        Req["HTTP Request"]
    end

    subgraph ExpressPipeline ["Express Server Pipeline"]
        Cors["CORS Headers Check"]
        Body["JSON Parser (512kb Limit)"]
        Logger["Morgan HTTP Logger"]
        Static["Static File Provider (/dist or /frontend)"]
        Router["API Router (/api/v1)"]
        
        subgraph Endpoints ["API Routes"]
            E1["GET /health"]
            E2["GET /geocode/search"]
            E3["GET /geocode/reverse"]
            E4["POST /routes"]
            E5["POST /safety/zones"]
            E6["POST /journeys/share"]
            E7["GET /journeys/:id"]
            E8["POST /support"]
        end
        
        ErrorHandler["Global Error Handler (errorHandler.js)"]
    end

    Req --> Cors --> Body --> Logger --> Static --> Router
    Router --> E1
    Router --> E2
    Router --> E3
    Router --> E4
    Router --> E5
    Router --> E6
    Router --> E7
    Router --> E8
    Endpoints -. Error .-> ErrorHandler
```

---

### 4. API Request-Response Lifecycle

Each client request undergoes strict validation, cache verification, upstream proxy execution, and response normalization:

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Client UI
    participant FE as Frontend Service
    participant GW as Express Gateway (/api/v1)
    participant VAL as Validator Middleware
    participant CS as CacheService (In-Memory)
    participant EXT as Upstream (OSRM / Nominatim)
    participant ENG as Safety Scoring Engine

    User->>FE: Triggers Action (e.g. Search Address / Find Route)
    FE->>GW: HTTP GET / POST Request
    GW->>VAL: Validate Query / Body Parameters
    alt Validation Failure
        VAL-->>FE: HTTP 400 Bad Request { status: 'error', message: '...' }
        FE-->>User: Display Toast Warning Banner
    else Validation Success
        VAL->>CS: Check Cache Key (Coordinate / Query Hash)
        alt Cache Hit
            CS-->>GW: Return Cached JSON Payload
            GW-->>FE: HTTP 200 OK (Served from Cache)
            FE-->>User: Render UI Immediately
        else Cache Miss
            GW->>EXT: Fetch Upstream API with AbortController Timeout
            alt Upstream Failure / Timeout
                EXT-->>GW: 504 / AbortError / Network Failure
                GW->>ENG: Trigger Offline Heuristic Fallback
                ENG-->>GW: Return Deterministic Synthetic Routes
                GW-->>FE: HTTP 200 OK (Offline Fallback Payload)
                FE-->>User: Display Offline Safe Route with Notification
            else Upstream Success
                EXT-->>GW: Upstream Raw Data (JSON)
                GW->>ENG: Pass Geometries to Safety Scoring Engine
                ENG-->>GW: Attach Safety Scores & Breakdown
                GW->>CS: Store Result in Cache with TTL
                GW-->>FE: HTTP 200 OK { status: 'success', data: [...] }
                FE-->>User: Draw Routes, Cards & Safety Badges
            end
        end
    end
```

---

### 5. Detailed Operational Workflows

#### 5.1 Route Calculation & Safety Analysis Workflow
```mermaid
flowchart TD
    A["User Inputs Origin & Destination"] --> B["GeocodingService resolves Coordinates [lat, lng]"]
    B --> C["RouteController calls RoutingService.getRoutes(source, dest)"]
    C --> D["POST /api/v1/routes"]
    D --> E{"Cache Hit?"}
    E -- Yes --> F["Return Cached Route List"]
    E -- No --> G["Query Project OSRM Foot Engine with 6s Timeout"]
    G -- Success --> H["Extract Candidate Foot Geometries"]
    G -- Failure / Timeout --> I["Trigger getFallbackRoutes() Deterministic Vector Offset"]
    H --> J["Anchor to Closest Andhra Pradesh City or Dynamic Fixture"]
    I --> J
    J --> K["safetyService samples Route Steps (every ~15th vertex)"]
    K --> L["Calculate Haversine Proximity to Police, Lights, Transit, Crowd, Risk"]
    L --> M["Compute Sub-scores: Lighting (35%), Crowd (25%), Police (20%), Transit (10%), Traffic (10%)"]
    M --> N["Apply High-Risk Danger Zone Penalties (-30 pts per intersection)"]
    N --> O["Sort Routes: Safest, Balanced, Fast"]
    O --> P["Cache Result (TTL 5 mins) & Return JSON Response"]
    P --> Q["RouteRenderer draws color-coded SVG polylines on Leaflet map"]
    Q --> R["Render RouteCardComponent with Safety Badges & Factor Bars"]
```

#### 5.2 Emergency SOS Activation & Alarm Workflow
```mermaid
stateDiagram-v2
    [*] --> Idle: Application Running

    Idle --> CountdownStarted: User Presses & Holds SOS Button
    
    state CountdownStarted {
        [*] --> TimerRunning
        TimerRunning --> AudioBeep: 440 Hz Beep Synthesized
        AudioBeep --> Decrement: Second Elapsed
        Decrement --> TimerRunning: Time Left > 0
    }

    CountdownStarted --> Idle: User Releases Button Before 3 Seconds (cancelCountdown)
    
    CountdownStarted --> SOSActive: Timer Reaches 0 Seconds

    state SOSActive {
        [*] --> CaptureGPS: navigator.geolocation.getCurrentPosition()
        CaptureGPS --> DisplayOverlay: Show Fullscreen Red Flashing Overlay
        DisplayOverlay --> StartSiren: Web Audio Oscillator sweeps 600Hz - 1200Hz
        StartSiren --> DispatchContacts: Simulate SMS Beacon to All Registered Contacts
        DispatchContacts --> LogIncident: Record Coordinates & Timestamp in localStorage
    }

    SOSActive --> SirenMuted: User Taps 'Mute Siren'
    SirenMuted --> SOSActive: User Taps 'Unmute Siren'
    
    SOSActive --> Idle: User Taps 'Deactivate SOS' (Audio Context Cleared, Overlay Closed)
```

#### 5.3 Live Journey Tracking & Sharing Workflow
```mermaid
flowchart TD
    A["User Clicks 'Start Safest Journey' on Selected Route"] --> B["JourneyController initializes with Route Coordinates"]
    B --> C["Interpolate Waypoints (25 discrete stepping nodes)"]
    C --> D["Place Animated Walker Marker on Map & Center Viewport"]
    D --> E["Store Session in localStorage (safepath_active_journey)"]
    E --> F["Start Stepping Interval Timer (300s total duration / steps)"]
    
    subgraph ActiveJourneyLoop ["Active Stepping Loop"]
        F --> G["Advance currentCoordsIndex by 1"]
        G --> H["Move Simulated Marker (L.marker.setLatLng)"]
        H --> I["Update Progress Bar, Distance Remaining & ETA Clock"]
        I --> J{"Check Proximity to Nearby Features"}
        J -- "Police Station < 200m" --> K["Emit 'Entering security area: Police' to Live Feed"]
        J -- "Well-lit Corridor < 150m" --> L["Emit 'Passing under well-lit street' to Live Feed"]
        J -- "High-risk Zone < 100m" --> M["Emit Warning to Feed & Flash Caution Toast"]
        K --> N{"Destination Reached?"}
        L --> N
        M --> N
        N -- No --> G
        N -- Yes --> O["Clear Interval, Trigger Destination Reached Toast, Release Markers"]
    end

    subgraph SharingFlow ["Spectator Sharing Sub-flow"]
        P["User Taps 'Share Live Link'"] --> Q["POST /api/v1/journeys/share { routeId, routes }"]
        Q --> R["Backend assigns ID: TRK-XXXXXX & stores in activeTrips Map"]
        R --> S["Client copies URL: /spectator?tripId=TRK-XXXXXX&routeId=route-0"]
        S --> T["Spectator opens URL in another browser"]
        T --> U["Frontend detects tripId param on load & calls GET /api/v1/journeys/:id"]
        U --> V["Renders Read-Only Spectator View with Route & Live Markers"]
    end

    B -.-> P
```

#### 5.4 Hierarchical FAQ & Customer Support Workflow
```mermaid
stateDiagram-v2
    [*] --> Closed: Chat Bubble Floating Bottom-Right

    Closed --> Level1_MainMenu: User Clicks FAB (#sp-chat-fab)
    
    state Level1_MainMenu {
        [*] --> Display5Categories
        note right of Display5Categories
            1. How does SafePath work?
            2. How do Safety Scores work?
            3. How does Navigation work?
            4. How does Emergency SOS work?
            5. How does Live Journey Sharing work?
            + [Contact Customer Support]
        end note
    }

    Level1_MainMenu --> Level2_Subquestions: User Selects Category
    
    state Level2_Subquestions {
        [*] --> DisplayCategorySubquestions
        note right of DisplayCategorySubquestions
            Displays 4-5 contextual questions
            specific to selected category.
            Header shows Category Title & Back Arrow.
            + [Contact Customer Support]
        end note
    }

    Level2_Subquestions --> Level1_MainMenu: User Clicks Back Arrow / Main Menu Button
    
    Level2_Subquestions --> Level3_Answer: User Clicks Subquestion
    
    state Level3_Answer {
        [*] --> RenderHistory
        note right of RenderHistory
            Appends User Question Bubble (Purple)
            Appends System Answer Bubble (Dark)
            Renders 'Back to Category' and 'Main Menu' action buttons
            + [Contact Customer Support]
        end note
    }

    Level3_Answer --> Level2_Subquestions: User Clicks 'Back to Category'
    Level3_Answer --> Level1_MainMenu: User Clicks 'Main Menu'
    
    Level1_MainMenu --> CustomerSupportForm: User Clicks 'Contact Customer Support'
    Level2_Subquestions --> CustomerSupportForm: User Clicks 'Contact Customer Support'
    Level3_Answer --> CustomerSupportForm: User Clicks 'Contact Customer Support'
    
    state CustomerSupportForm {
        [*] --> RenderForm
        note right of RenderForm
            Inputs: Name, Email, Subject, Description
            Validation: Non-empty, Regex email format
            Submits POST /api/v1/support
            Displays Ticket ID: SP-XXXXXX on Success
        end note
    }

    CustomerSupportForm --> Level1_MainMenu: User Clicks Back Arrow / Main Menu
    Level1_MainMenu --> Closed: User Clicks Close Icon (#sp-chat-close)
```

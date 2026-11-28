# SafePath – Personal Safety Route Navigation Platform
## Technical Documentation Report: 05 — Comprehensive UI/UX & Interaction Design Analysis

---

### 1. Design System & Aesthetic Foundation

SafePath is engineered using a **Glassmorphic Dark Theme** designed to minimize screen glare during night travel while maximizing the legibility of safety indicators, map polylines, and emergency triggers.

#### 1.1 Color Palette & Visual Tokens
The user interface design system is declared via CSS custom properties in `frontend/src/styles/style.css`:

```css
:root {
    /* Background Surface Tokens */
    --bg-darker: #0b0e17;        /* Ultra-dark base canvas behind map */
    --bg-dark: #121826;          /* Deep navy-slate surface for sidebar and panels */
    --bg-panel: rgba(22, 30, 49, 0.7); /* Translucent glass container */
    --border-color: rgba(255, 255, 255, 0.08); /* 1px subtle glass boundary */
    
    /* Typography Tokens */
    --text-primary: #f3f4f6;     /* High-contrast off-white for titles */
    --text-muted: #9ca3af;       /* Secondary gray for labels and helper text */
    --text-dark: #1e293b;        /* Charcoal for light badges */

    /* Accent & Brand Tokens */
    --color-primary: #6366f1;    /* Vibrant Indigo (Brand accent, Start marker) */
    --color-primary-hover: #4f46e5;
    --color-primary-glow: rgba(99, 102, 241, 0.25);

    /* Semantic Safety Color Tokens */
    --color-safe: #10b981;       /* Emerald Green (Safest route, High safety score) */
    --color-safe-glow: rgba(16, 185, 129, 0.25);
    
    --color-caution: #f59e0b;    /* Amber Orange (Balanced route, Moderate risk) */
    --color-caution-glow: rgba(245, 158, 11, 0.25);
    
    --color-danger: #ef4444;     /* Crimson Red (Destination marker, SOS, Danger zones) */
    --color-danger-glow: rgba(239, 68, 68, 0.35);
    --color-danger-bright: #ff3b3b;
}
```

#### 1.2 Typography Hierarchy
- **Header Font Family:** `'Outfit', sans-serif` (Weights: 600, 700, 800) — Used for platform titles, route headers, safety scores, and modal alerts.
- **Body & Microcopy Font Family:** `'Inter', sans-serif` (Weights: 300, 400, 500, 600) — Clean geometric grotesque font optimized for high legibility at 12px–14px sizes on mobile screens.

#### 1.3 Layout Architecture & Responsive Breakpoints
- **Desktop Layout (`> 768px`):** Split-screen layout. The left sidebar occupies a fixed width of `420px` with internal vertical scrolling, while the remaining viewport width is assigned to the interactive Leaflet map canvas (`flex: 1`).
- **Sidebar Collapse Mode:** Clicking the `#toggleSidebar` button triggers a smooth CSS transition (`transform: translateX(-370px)`), collapsing the sidebar to a thin 50px strip to maximize map viewing area.
- **Mobile Responsive Layout (`<= 768px`):** The sidebar shifts to an overlay drawer. Navigation tabs collapse into a bottom reachability bar, keeping the SOS and route calculation buttons within thumb's reach.

---

### 2. Screen-by-Screen User Interface Breakdown

#### 2.1 The Application Shell & Sidebar Header
- **Component ID:** `.sidebar`, `.sidebar-header`
- **Visual Structure:** Located at the top of the left panel.
  - **Brand Logo:** A gradient shield icon (`fa-shield-halved`) followed by the stylized typography `SafePath` (with `Path` highlighted in indigo gradient).
  - **Language Selector (`#language-select`):** Compact dropdown allowing instant switching between `EN`, `हिन्दी`, `தமிழ்`, `ಕನ್ನಡ`, and `తెలుగు`.
  - **Collapse Toggle (`#toggleSidebar`):** Circular button with a chevron icon (`fa-chevron-left`) that collapses the sidebar into the left margin.

#### 2.2 Navigation Tab Bar
- **Component ID:** `.sidebar-nav`
- **Tabs Provided:**
  1. `Find Route` (`[data-tab="routes-tab"]`, icon: `fa-route`): Route planning and safety comparisons.
  2. `SOS Center` (`[data-tab="sos-tab"]`, icon: `fa-triangle-exclamation`): Emergency panic button and incident logs.
  3. `Live Track` (`[data-tab="tracking-tab"]`, icon: `fa-location-crosshairs`): Real-time journey progress and sharing.
  4. `Settings` (`[data-tab="settings-tab"]`, icon: `fa-gear`): Emergency contact management and layer toggles.

---

#### 2.3 Screen 1: Find Route & Journey Planning (`#routes-tab`)

```
+------------------------------------------------------+
|  Plan Journey                                        |
|  [x] Starting Point                                  |
|  +--------------------------------------------+----+ |
|  | Enter starting address or click map...     |LOC | |
|  +--------------------------------------------+----+ |
|                                                      |
|  [o] Destination                                     |
|  +--------------------------------------------+----+ |
|  | Enter destination or click map...          |PIN | |
|  +--------------------------------------------+----+ |
|                                                      |
|  [ Calculate Safe Routes ]      [ Clear Map ]        |
|                                                      |
|  Available Routes                                    |
|  +-------------------------------------------------+ |
|  | Safest Route                        Score: 92/100| |
|  | 4.5 km  •  54 mins                  [SAFE]      | |
|  +-------------------------------------------------+ |
|  | Balanced Route                      Score: 78/100| |
|  | 4.1 km  •  49 mins                  [CAUTION]   | |
|  +-------------------------------------------------+ |
|                                                      |
|  Safety Score Breakdown (Selected: Safest Route)     |
|  Street Lighting     [====================]  90%     |
|  Crowd Density       [=================   ]  85%     |
|  Police Presence     [===============     ]  75%     |
|  Public Transit      [================    ]  80%     |
|  Traffic Conditions  [==============      ]  70%     |
|                                                      |
|  [ > Start Safest Journey ]                          |
+------------------------------------------------------+
```

- **Interactive Elements:**
  - **Starting Point Input (`#source-input`):** Text field with a 400ms debounced autocomplete listener. As the user types, `#source-suggestions` displays matching Nominatim addresses.
  - **Locate Me Button (`#btn-locate-source`):** Crosshair icon button querying `navigator.geolocation` to fill the current address and drop a blue marker pin.
  - **Destination Input (`#dest-input`):** Destination address input with autocomplete dropdown.
  - **Map Picker Button (`#btn-pick-dest`):** Activates map-click targeting mode, allowing the user to set destination coordinates by clicking anywhere on the map.
  - **Calculate Safe Routes Button (`#btn-find-routes`):** Validates both inputs, queries `/api/v1/routes`, draws polylines, and renders route cards.
  - **Clear Map Button (`#btn-clear-routes`):** Resets state, removes SVG polylines and search markers, and clears input boxes.
  - **Route Result Cards (`#route-cards-list`):** Dynamic cards for each calculated path. The active card displays a highlighted border (`#10b981` for safest), distance in kilometers, estimated walking time in minutes, and a color-coded safety pill.
  - **Safety Score Breakdown Card (`#safety-analysis-details`):** Shows animated progress bars for Street Lighting, Crowd Density, Police Presence, Public Transit, and Traffic Conditions.
  - **Start Safest Journey Button (`#btn-start-journey`):** Transitions the user directly to the Live Tracking tab and starts walking simulation.

---

#### 2.4 Screen 2: Interactive Map Canvas (`#map`)
- **Map Library:** Leaflet.js v1.9.4.
- **Base Tile Provider:** OpenStreetMap Standard raster tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`).
- **Default Geographic Center:** Vijayawada City Center (`16.5062° N, 80.6480° E`), initial zoom level 14.
- **Controls & Markers:**
  - **Zoom Control:** Positioned at the bottom-right corner.
  - **Source Marker:** Draggable blue pin with pulsing aura (`fa-location-dot`).
  - **Destination Marker:** Draggable red pin (`fa-flag-checkered`).
  - **Police Station Markers:** Blue circular icons with shield badge (`fa-building-shield`).
  - **Lighting Markers:** Yellow circular icons with lightbulb badge (`fa-lightbulb`).
  - **Crowd Clusters:** Amber/yellow dashed circular boundary rings.
  - **High-Risk Zones:** Red dashed circular boundary rings indicating hazard zones.
- **Quick-Access Floating Action Buttons (`.map-floating-controls`):**
  - **Recenter Button (`#btn-recenter-map`):** Recenter map to user's location or default center.
  - **Emergency SOS Shortcut (`#btn-quick-sos`):** Red pulsing button providing instant access to emergency panic overlay from the map.

---

#### 2.5 Screen 3: Emergency SOS Center (`#sos-tab`)

```
+------------------------------------------------------+
|  Emergency SOS Action                                |
|  Instantly alert emergency services & safety contacts|
|                                                      |
|                   ((  SOS  ))                        |
|                  Press and Hold                      |
|                                                      |
|  Active Safety Contacts                              |
|  • Mom (+91 9876543210)                              |
|  • Campus Security (+91 6123456789)                  |
|                                                      |
|  Emergency Numbers                                   |
|  [ Call Police (100) ]     [ Women Helpline (181) ]  |
|  [ Ambulance (108) ]       [ Fire Services (101) ]   |
|                                                      |
|  Recent Security Alerts                              |
|  • 15 Nov, 09:30 PM — SOS Signal Sent (Benz Circle)  |
+------------------------------------------------------+
```

- **Interactive Elements:**
  - **Big SOS Trigger Button (`#btn-sos-trigger`):** Massive 140px red circular button. Uses `mousedown`/`touchstart` and `mouseup`/`touchend` listeners with a 3-second hold requirement.
  - **Active Safety Contacts Preview (`#sos-contacts-list-preview`):** Lists configured emergency contacts.
  - **Emergency Call Grid:** One-tap `tel:` links to national emergency hotlines: Police (`tel:100`), Women Helpline (`tel:181`), Ambulance (`tel:108`), Fire Services (`tel:101`).
  - **Recent Security Alerts (`#sos-history-log`):** Chronological feed of past SOS activations with coordinates, location name, and timestamp.

---

#### 2.6 Screen 4: Full-Screen SOS Countdown & Active Alarm Modals
- **Fullscreen Countdown Overlay (`#sos-overlay`):**
  - Displays when SOS is held for 3 seconds.
  - Shows an amber warning shield, a 3-second countdown number (`#sos-countdown-timer`), and an audible 440 Hz countdown beep per second.
  - Features a prominent **"Cancel Alert"** button (`#btn-cancel-sos`) to prevent false alarms.
- **Live SOS Active Screen (`#sos-active-overlay`):**
  - Displays if countdown reaches 0 without cancellation.
  - Red flashing shield (`fa-triangle-exclamation`) with a blinking title: `SOS SIGNAL ACTIVE`.
  - Displays live device GPS coordinates (`#sos-active-coords`).
  - Lists notified emergency contacts with simulated SMS delivery checkmarks.
  - Plays the continuous 600 Hz – 1200 Hz Web Audio emergency siren.
  - Controls: **"Mute Siren"** button (`#btn-mute-siren`) and **"Deactivate SOS"** button (`#btn-stop-sos`).

---

#### 2.7 Screen 5: Live Journey Tracking & Sharing (`#tracking-tab`)
- **Inactive State (`#tracking-inactive`):** Displays when no journey is active, guiding the user to select a route and tap "Start Safest Journey".
- **Active Tracking State (`#tracking-active`):**
  - **Status Indicator:** Glowing green pulse indicator with `SECURE` label (`#track-safety-status`).
  - **Progress Bar (`#track-progress`):** Fills dynamically from 0% to 100% as the walker marker traverses waypoints.
  - **Stats Display:** Live distance remaining in kilometers (`#track-distance`) and remaining time in minutes (`#track-eta`).
  - **Share Live Link Button (`#btn-share-link`):** Invokes `/api/v1/journeys/share`, copies spectator tracking URL to clipboard, and displays confirmation toast.
  - **End Journey Button (`#btn-end-journey`):** Terminates simulation, clears tracking marker, and resets state.
  - **Live Security Feed (`#alert-feed-list`):** Real-time event log recording journey initiation, proximity notifications (e.g., *"Entering security area: Suryaraopet Police Station"*), and destination completion.

---

#### 2.8 Screen 6: Settings & Layer Customization (`#settings-tab`)
- **Emergency Contacts Form (`#add-contact-form`):** Input fields for contact name and 10-digit Indian mobile number (enforces `pattern="[6-9][0-9]{9}"`).
- **Contacts List (`#settings-contacts-list`):** List of registered contacts with individual trash-can remove buttons (`fa-trash`).
- **Map Base Layer Toggle (`#toggle-google-tiles`):** Switch between OpenStreetMap raster tiles and alternative tile layer.
- **Map Customization Toggles:**
  - Show Safety Heatmap (`#toggle-heatmap`): Toggles crowd circles.
  - Show Well-Lit Corridors (`#toggle-lighting`): Toggles lightbulb markers.
  - Show Police Stations (`#toggle-police`): Toggles police station markers.

---

#### 2.9 Screen 7: Hierarchical FAQ & Customer Support Chatbot (`#sp-chat-root`)
- **Floating Action Button (`#sp-chat-fab`):** 56px circular floating button positioned at `bottom: 160px; right: 20px` (sits above map controls without interference).
- **Chat Window (`#sp-chat-window`):** 390px wide by 600px max-height glassmorphic panel.
- **Header:** Title "SafePath Help", contextual subtitle, back arrow (`#sp-back-btn`), main menu home button (`#sp-menu-btn`), and close button (`#sp-chat-close`).
- **Three-Level Navigation Flow:**
  - **Level 1 (Main Categories):** 5 clickable category cards with FontAwesome icons.
  - **Level 2 (Contextual Subquestions):** 4–5 category-specific questions.
  - **Level 3 (Answers):** Question bubble (purple) and answer bubble (dark) rendered in chat history, accompanied by "Back to Category" and "Main Menu" action buttons.
- **Customer Support Form View:**
  - Input fields: Full Name, Email Address, Subject, Description.
  - Submits to `POST /api/v1/support`.
  - Displays green confirmation banner with generated Ticket ID (e.g., `SP-M1OUXD`) on success.

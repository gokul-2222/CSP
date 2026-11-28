# SafePath – Personal Safety Route Navigation Platform
## Technical Documentation Report: 08 — Security Audit, Testing Verification & Deployment

---

### 1. Comprehensive Security & Privacy Audit

#### 1.1 Credential & Secret Management
- **Zero Hardcoded Secrets in Codebase:** An automated audit of all source files confirms **zero API keys, private tokens, database passwords, or third-party credentials** are embedded in tracked git files.
- **Environment Variable Hygiene:**
  - Sensitive runtime variables are isolated in `backend/.env`.
  - Both `backend/.env` and `frontend/.env` are strictly excluded from version control via `.gitignore`.
  - A standardized template `backend/.env.example` is provided with sanitized defaults.
- **Keyless External Dependencies:** By transitioning from proprietary APIs (Google Maps Platform / CartoDB) to open-source protocols (OpenStreetMap tiles, Project OSRM foot engine, and OSM Nominatim), SafePath operates without requiring client-side billing tokens or private secret keys.

#### 1.2 Input Validation & Boundary Defense
- **Middleware Validation (`validator.js`):**
  - Query parameters and JSON request bodies undergo strict validation ensuring values are neither `undefined` nor empty strings `""`.
  - Fixes falsy evaluation bugs (such as `!req.query.lat` rejecting legitimate `0.0°` equator coordinates).
- **Coordinate Bound Checks (`routingController.js:20` & `routingService.js:20`):**
  - Origin and destination coordinates must be two-element numeric arrays.
  - Latitude is bounded within $[-90.0, 90.0]$ and longitude within $[-180.0, 180.0]$. Out-of-bounds coordinates return `HTTP 400 Bad Request`.
- **Email Regex Guard (`api.js:43`):**
  - The customer support endpoint enforces standard email structure verification (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`) before processing tickets.
- **JSON Payload Ceiling (`server.js:23`):**
  - Express body-parser is capped at `512kb` (`express.json({ limit: '512kb' })`), mitigating Denial-of-Service (DoS) memory exhaustion attacks from bloated JSON payloads.

#### 1.3 User Privacy & Data Protection
- **Client-Side Contact Confinement:** Emergency contacts (`safepath_contacts`) and incident history logs (`safepath_sos_history`) are stored strictly inside the user's browser `window.localStorage`. They are **never sent to or stored in a backend database**, ensuring zero risk of centralized contact harvesting or mass data leaks.
- **Trip Obfuscation & Ephemeral Sessions:**
  - Spectator links are identified by randomized, high-entropy 6-character alphanumeric tokens (e.g., `TRK-M1OUXD`).
  - There is no enumerable auto-incrementing ID structure, preventing sequential scraping of other users' journeys.
  - Active trips reside solely in transient Node.js memory (`activeTrips = new Map()`) and are erased when the server process recycles.

#### 1.4 Identified Security Gaps & Mitigation Roadmap
1. **Absence of Server-Side Rate Limiter:** The Express server does not currently mount `express-rate-limit`. *Recommendation: Introduce a 100 req/15 min IP rate limiter on `/api/v1/routes` and `/api/v1/geocode/*` to prevent upstream Nominatim abuse.*
2. **Wildcard CORS Default:** Defaults to `CORS_ORIGIN=*` in development mode. *Recommendation: Bind strict domain origin (`https://safepath.domain.com`) in production.*
3. **HTTP Transmission:** The development server operates over unencrypted HTTP. *Recommendation: Enforce TLS/HTTPS termination via reverse proxy (Nginx or Cloudflare) in production to protect live GPS coordinate broadcasts from interception.*

---

### 2. Testing & Quality Assurance Verification

The SafePath platform has undergone extensive live API testing, integration verification, and manual functional audits.

#### 2.1 Automated Test Suite (`verify.ps1`)
The repository includes an automated 13-point test harness (`verify.ps1`) executing end-to-end integration tests across both the backend server (Port 5000) and the Vite frontend proxy (Port 5173).

```
============================================================
 SafePath Navigator — Live Verification Test Suite
============================================================
 Test 1:  Backend Health Check                 [PASS]
 Test 2:  Geocode Search: Vijayawada           [PASS] (Returned real municipal coordinates)
 Test 3:  Geocode Search: JNTU                 [PASS] (Resolved academic landmark)
 Test 4:  Geocode Search: Benz Circle          [PASS] (Resolved arterial junction)
 Test 5:  Geocode Search: Hospital Vijayawada  [PASS] (Resolved medical infrastructure)
 Test 6:  Geocode Search: Visakhapatnam        [PASS] (Resolved coastal city center)
 Test 7:  Geocode Search: Empty Query (400)    [PASS] (Correctly rejected with HTTP 400)
 Test 8:  Reverse Geocode: Valid Coords        [PASS] (Resolved: MG Road, Vijayawada Urban)
 Test 9:  Reverse Geocode: Invalid (400)       [PASS] (Rejected lat=999 with HTTP 400)
 Test 10: Multi-Route Planning POST /routes    [PASS] (Returned 3 routes; Safest score: 88)
 Test 11: Frontend Web Application (Port 5173) [PASS] (Returned HTTP 200 OK)
 Test 12: Vite Proxy /api/v1/health via 5173   [PASS] (Proxied cleanly to backend 5000)
 Test 13: Live Journey Share & Retrieve Cycle  [PASS] (POST share -> GET tripId round-trip)
============================================================
 TOTAL PASSED: 13 / 13 (100% Success Rate)
============================================================
```

#### 2.2 Functional Test Execution Matrix

| Test ID | Module | Interaction / Input | Expected Result | Verified Result | Status |
|---|---|---|---|---|---|
| **TC-01** | Navigation | Enter "JNTU Kakinada" in start input | Autocomplete dropdown renders matching college landmarks | Displays 3+ relevant landmarks; selection sets pin | **PASS** |
| **TC-02** | Navigation | Drag source blue pin to new road | Marker fires `dragend`; triggers `/api/v1/geocode/reverse` | Input text updates with new street address | **PASS** |
| **TC-03** | Routing | Click "Calculate Safe Routes" | 3 routes rendered with distinct colors and cards | Emerald green Safest route highlighted by default | **PASS** |
| **TC-04** | Map Layers | Toggle "Show Police Stations" switch off | Blue shield markers cleared from `policeLayer` | Layer cleanly hidden without re-rendering map | **PASS** |
| **TC-05** | SOS Panic | Click and hold big SOS button for 3s | Fullscreen modal appears with 3s countdown & beeps | Countdown timer decrements with audible beeps | **PASS** |
| **TC-06** | SOS Panic | Click "Cancel Alert" at 1 second left | Modal dismisses; timer cleared; no siren sounds | Modal closes immediately; toast confirms cancellation | **PASS** |
| **TC-07** | SOS Panic | Allow countdown to reach 0 | Red flashing active screen; Web Audio siren plays | Siren sweeps 600–1200Hz; simulated SMS list displayed | **PASS** |
| **TC-08** | SOS Siren | Click "Mute Siren" button | Siren audio output ceases immediately | Audio context gain ramps to 0; alert remains active | **PASS** |
| **TC-09** | Live Track | Click "Start Safest Journey" | Tab switches to Live Track; walker pin animates | Stepping marker advances every 12s; ETA updates | **PASS** |
| **TC-10** | Live Track | Proximity to police station during walk | Event detected within 200m radius | Live security feed logs: *"Entering security area"* | **PASS** |
| **TC-11** | Share Link | Click "Share Live Link" | Generates trip ID and copies `/spectator?tripId=...` | Clipboard populated; toast confirms copy | **PASS** |
| **TC-12** | Localization | Select "తెలుగు" from language dropdown | Entire UI text updates to Telugu script | All buttons, headers, and tabs translated instantly | **PASS** |
| **TC-13** | Chatbot | Click floating FAB; select Category 1 | View transitions to 5 subquestions with back button | Smooth slide animation; contextual questions displayed | **PASS** |
| **TC-14** | Chatbot | Click "What is SafePath?"; click Main Menu | Question/answer bubbles appear; returns to level 1 | Conversation history preserved; returns to main menu | **PASS** |
| **TC-15** | Support | Submit valid form in chatbot | HTTP POST to `/api/v1/support` | Green banner confirms Ticket ID `SP-XXXXXX` | **PASS** |

---

### 3. Deployment & Production Setup Manual

#### 3.1 System Prerequisites
- **Node.js:** v18.0.0 or higher (Active LTS recommended).
- **npm:** v9.0.0 or higher.
- **Operating Systems:** Windows 10/11, Ubuntu 20.04/22.04 LTS, macOS Monterey+.

#### 3.2 Installation Commands
From the project root directory (`C:\Users\rites\Desktop\SF`):

```bash
# 1. Install all dependencies across both frontend and backend
npm run install:all
```
*Behind the scenes, this executes:*
```bash
cd backend && npm install
cd ../frontend && npm install
```

#### 3.3 Running in Development Mode
Launch both development servers in separate terminal sessions:

```bash
# Terminal 1: Start Express Backend API Gateway (Port 5000)
npm run dev:backend

# Terminal 2: Start Vite Frontend Client (Port 5173)
npm run dev:frontend
```

- **Frontend Application:** `http://localhost:5173`
- **Backend API Direct:** `http://localhost:5000/api/v1/health`

#### 3.4 Compiling for Production Deployment
```bash
# 1. Compile frontend client into optimized production bundle
cd frontend
npm run build

# Assets are emitted into frontend/dist/ (index.html, CSS, JS chunks)
```

In production mode, the Express server in `backend/src/server.js` automatically detects `frontend/dist` and serves the compiled application:
```bash
# 2. Start the unified production server
cd ../backend
node src/server.js
```
The entire application (UI + REST API) is now accessible on a single port (`http://localhost:5000`).

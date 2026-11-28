# SafePath – Personal Safety Route Navigation Platform
## Technical Documentation Report: 01 — Project Overview & Academic Framework

---

### 1. Executive Summary & Academic Identification

**SafePath** (also identified in codebase artifacts as *SafeRoute Navigator*) is an interactive, safety-centric navigation and emergency assistance platform engineered to address urban personal safety vulnerabilities for pedestrians, students, and night commuters. Unlike conventional commercial navigation platforms (such as Google Maps or Apple Maps) that optimize pathfinding strictly for travel time, distance, or vehicular congestion, SafePath treats **personal safety as the primary routing constraint**.

The project was developed as a formal **Community Service Project (CSP)** under the academic curriculum of the **Department of Computer Science and Engineering (Artificial Intelligence and Machine Learning)** at **University College of Engineering Kakinada (UCEK), Jawaharlal Nehru Technological University Kakinada (JNTUK)**, Andhra Pradesh, India.

#### Academic Credentials & Project Attribution
- **Institution:** University College of Engineering Kakinada (Autonomous), JNTU Kakinada, Andhra Pradesh, India (PIN: 533003).
- **Department:** Department of Computer Science and Engineering (Specialization: Artificial Intelligence and Machine Learning).
- **Academic Degree:** Bachelor of Technology (B.Tech) in Computer Science and Engineering (AIML), III Year I Semester (Academic Year: 2025–2026).
- **Project Duration:** 12 Weeks (Sprint-based iterative development).
- **Faculty Supervisor / Project Guide:** **Dr. Suneetha Eluri**, Assistant Professor, Department of CSE, UCEK, JNTUK.
- **Head of the Department (HOD):** **Dr. N. Ramakrishnaiah**, Professor & HOD, Department of CSE, UCEK, JNTUK.
- **Official Team Name:** Team SafePath.
- **Project Repository:** [https://github.com/riteshgali45-svg/saferoute.git](https://github.com/riteshgali45-svg/saferoute.git)

#### Team Member Distribution & Responsibilities
| Roll Number | Student Name | Assigned Module & Primary Responsibility |
|---|---|---|
| **24021A4212** | **Ritesh** | Requirement Analysis, Software Requirements Specification (SRS), Architecture Planning & Verification |
| **24021A4213** | **Gokul** | Frontend UI Architecture, Leaflet Map Integration & Dark-Theme Glassmorphic UI Design |
| **24021A4214** | **Sujiraju** | Quality Assurance, API Integration Testing, End-to-End Test Suite (`verify.ps1`) |
| **24021A4215** | **Sarvesh** | Backend Service Architecture, Routing & Safety Algorithms, Geocoding Proxy Services |
| **24021A4216** | **Bharath Sai** | Deployment Pipeline, State Management Integration, Maintenance & Customer Support Engine |

---

### 2. Problem Statement & Motivation

#### 2.1 The Traditional Navigation Dilemma
Commercial navigation algorithms rely on graph traversal variants (such as Dijkstra's algorithm or A* search) configured with edge weights corresponding to distance $d$ or vehicular travel time $t = \frac{d}{v}$. Under these models:
- An unlit, deserted alleyway is evaluated as superior to a brightly illuminated commercial avenue if it shaves 45 seconds off travel time.
- Isolated shortcuts across industrial canals or unpatrolled rail tracks are prioritized over arterial corridors staffed by police kiosks.
- Pedestrians walking alone at 23:00 are routed through high-crime risk zones simply because traffic flow on those roads is zero.

#### 2.2 The Emergency Assistance Latency Gap
When safety incidents occur in transit, victims experience severe psychological panic and physical stress. In high-stress scenarios:
- Dialing numbers manually or navigating multi-level contact apps takes between 15 to 45 seconds.
- Describing geographic coordinates verbally over a voice call during an assault or stalking situation is frequently impossible.
- Standard smartphones lack a standalone, one-gesture physical panic deterrence mechanism that simultaneously broadcasts coordinates, alerts contacts, and produces an audible deterrent without requiring an external hardware accessory.

#### 2.3 Societal Need & Target Demographics
SafePath directly serves vulnerable commuter segments across Indian urban and suburban municipalities:
1. **University & College Students:** Students commuting between hostels, libraries, private tuition centers, and bus stops during early morning or late evening hours (e.g., surrounding JNTUK campus corridors).
2. **Women Traveling Alone:** Commuters requiring verifiable safety intelligence regarding street illumination, police presence, and crowd density.
3. **Late-Shift Workers:** IT, healthcare, hospitality, and retail personnel returning home during off-peak hours when public transport frequency is degraded.
4. **Parents & Guardians:** Families requiring real-time, non-intrusive visibility into a student's commute through live journey links.
5. **New Residents / Visitors:** Solo travelers navigating unfamiliar municipal layouts who lack prior local knowledge of safe corridors.

---

### 3. Core Pillars & Value Proposition

SafePath operationalizes personal safety through three synchronized operational pillars:

```
                          ┌────────────────────────────────────────────────────────┐
                          │               SAFEPATH THREE PILLARS                   │
                          └────────────────────────────────────────────────────────┘
                                      │                        │
             ┌────────────────────────┴────────┐               │
             ▼                                 ▼               ▼
┌─────────────────────────┐       ┌─────────────────────────┐   ┌─────────────────────────┐
│     PILLAR 1:           │       │       PILLAR 2:         │   │       PILLAR 3:         │
│ SAFETY-FIRST NAVIGATION │       │   EMERGENCY SOS BEACON  │   │   LIVE JOURNEY TRACKING │
│                         │       │                         │   │                         │
│ • Multi-Route Ranking   │       │ • 3-Second Hold Guard   │   │ • Unique Spectator URL  │
│ • Composite Score (0-100│       │ • Web Audio Siren       │   │ • Real-time Stepping    │
│ • Street Light Corridors│       │ • Emergency Contacts    │   │ • Dynamic Security Feed │
│ • Police Beat Stations  │       │ • Instant Dial Helpline │   │ • ETA & Distance Sync   │
│ • High-Risk Avoidance   │       │ • Local Incident Log    │   │ • No-Login Spectator UI │
└─────────────────────────┘       └─────────────────────────┘   └─────────────────────────┘
```

#### Pillar 1: Safety-First Navigation & Multi-Route Analysis
- Computes up to 3 alternative walking routes (Safest, Balanced, Fast) between any origin and destination coordinates.
- Each route is segmented and sampled against geospatial safety parameters: street illumination lux, police station proximity, crowd density indices, public transit hubs, and historical hazard zones.
- Provides a transparent, categorical Safety Score (0–100) and an itemized factor breakdown card so commuters make informed, autonomous decisions.

#### Pillar 2: Rapid Emergency SOS Alerting
- A dedicated, high-contrast SOS emergency action system designed for rapid execution under stress.
- Features a **3-second press-and-hold trigger** that prevents accidental activations while ensuring immediate availability.
- Synthesizes an acoustic emergency siren (600 Hz – 1200 Hz frequency sweep) locally via the browser's **Web Audio API**, functioning instantly without network requests or external MP3 file assets.
- Captures device latitude/longitude coordinates and simulates automated SMS/beacon dispatch to pre-configured emergency contacts.
- Embeds direct-dial access to national emergency hotlines: Police / ERSS (`100`), Women Helpline (`181`), Ambulance (`108`), and Fire Services (`101`).

#### Pillar 3: Live Journey Tracking & Link Sharing
- Turns route navigation into an active monitoring session.
- Generates a unique, short-lived spectator token (e.g., `TRK-M1OUXD`) enabling trusted contacts to track the user's progress through a lightweight web link (`/spectator?tripId=...`) without requiring an account or app installation.
- Features a real-time journey simulation engine that monitors route milestones, distance covered, remaining time, and emits contextual safety feed alerts.

---

### 4. Project Objectives & Scope of Work

#### 4.1 Functional Objectives
1. **Geospatial Autocomplete & Geocoding:** Enable natural-language text searching for street addresses, landmarks, colleges, and transit points across Andhra Pradesh and India via an authenticated Nominatim proxy.
2. **Reverse Geocoding on Map Interaction:** Allow users to click or drag marker pins on the map to resolve precise street addresses instantaneously.
3. **Multi-Alternative Route Extraction:** Request routing geometries from the Open Source Routing Machine (OSRM) foot-routing engine, with an offline deterministic geometric fallback generator if external services are unreachable.
4. **Algorithmic Safety Scoring:** Execute a 5-factor weighted scoring algorithm that evaluates sampled coordinate steps against municipal safety features.
5. **Interactive Layer Customization:** Provide map layer controls allowing users to visually toggle well-lit corridors, crowd density zones, police stations, and danger overlays.
6. **Hierarchical FAQ & Customer Support:** Provide a client-side multi-level support assistant that answers common navigation, SOS, and safety questions, accompanied by a validated customer support ticketing endpoint.
7. **Multilingual Access:** Provide immediate, client-side translation across 5 regional Indian languages: English, Hindi (हिन्दी), Tamil (தமிழ்), Kannada (ಕನ್ನಡ), and Telugu (తెలుగు).

#### 4.2 Technical Boundaries & Constraints
- **Client Architecture:** Modern Single-Page Application (SPA) built with pure modular ECMAScript (Vanilla ES6+), bundled with Vite. No heavy front-end frameworks (React/Angular) in the active production build, minimizing bundle size and execution latency on low-end mobile devices.
- **Backend Architecture:** REST API gateway built on Node.js and Express (ESM), handling CORS sanitization, caching, proxy rate-limiting, and safety calculations.
- **Mapping Engine:** Leaflet.js rendering vector layers over standard OpenStreetMap raster tiles (Zero proprietary API keys or billing dependencies).
- **Storage Tier:** In-memory `Map` storage on the backend for live spectator trips and cache entries; `localStorage` on the frontend for contacts, incident logs, language preferences, and active journey session recovery.
- **Safety Data Boundary:** Demonstrates concrete spatial points across key Andhra Pradesh cities (Vijayawada, Visakhapatnam, Kakinada, Tirupati, Guntur, Nellore, Kurnool) paired with an automated spatial anchor algorithm that synthetically generates contextual safety fixtures for any arbitrary global coordinate. All safety ratings are explicitly labeled as estimated/simulated data.

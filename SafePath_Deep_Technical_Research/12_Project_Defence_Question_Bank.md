# SafePath — Project Defence Question Bank (`12_Project_Defence_Question_Bank.md`)

**Total Questions: 260**
- **Section 1: Frontend (Q1–Q50)** — HTML structure, Leaflet usage, ES6 modules, state management, i18n, chatbot
- **Section 2: Backend & API (Q51–Q100)** — Express, middleware, Nominatim, OSRM, routes, controllers, services
- **Section 3: Mapping & Routing (Q101–Q150)** — Leaflet, OSM, OSRM, coordinate systems, route geometry, alternatives
- **Section 4: Safety Algorithm & Math (Q151–Q200)** — formula weights, thresholds, scoring, perturbation, database
- **Section 5: Architecture & Software Engineering (Q201–Q230)** — modularity, state, caching, persistence, security
- **Section 6: Practical, Debugging & Scenario (Q231–Q260)** — edge cases, failures, honest limitations, improvements

---

## Priority Defence Questions Quick Index

1. **"How exactly is 79% safety score calculated?"** → See **Q151**
2. **"How are three routes generated?"** → See **Q101**
3. **"Is the crowd density data real-time?"** → See **Q152**
4. **"Why does the route sometimes pass through buildings?"** → See **Q102**
5. **"What happens to shared journeys if the server restarts?"** → See **Q51**
6. **"What OSRM routing profile is used?"** → See **Q103**
7. **"How does the emergency siren work?"** → See **Q1**

---

## Section 1: Frontend Questions (Q1–Q50)

### Q1. [PRIORITY] How does the emergency siren work?
- **Answer**: It synthesizes a dual-tone sawtooth wave alarm client-side using the browser's Web Audio API. It creates an `AudioContext`, ramps a `GainNode` from `0` to `0.5` over `0.1s`, starts a `sawtooth` `OscillatorNode` at `700 Hz`, and uses a `400ms` `setInterval` to ramp frequency alternately between `1050 Hz` and `650 Hz` over `0.35s`.
- **File**: `frontend/src/sos/SOSController.js` (L83–116)
- **Function**: `SOSController.startEmergencySiren()`
- **Code**: `SOSState.oscillator.type = 'sawtooth'; SOSState.oscillator.frequency.linearRampToValueAtTime(targetFreq, SOSState.audioCtx.currentTime + 0.35);`
- **Simple explanation**: The browser generates a loud, alternating 650–1050 Hz sawtooth siren directly through the Web Audio API without needing any audio files.

### Q2. How is the frontend entry point loaded in the browser?
- **Answer**: `index.html` loads Leaflet 1.9.4 from unpkg CDN and then loads `/src/main.js` as a native ES6 module (`type="module"`), which runs initialization inside a `DOMContentLoaded` listener.
- **File**: `frontend/index.html` (L414–417), `frontend/src/main.js` (L35)
- **Function**: `DOMContentLoaded` callback
- **Code**: `<script type="module" src="/src/main.js"></script>`
- **Simple explanation**: The HTML page loads Leaflet first and then starts our modular JavaScript entry point once the DOM is ready.

### Q3. How are DOM references managed in `main.js`?
- **Answer**: All frequently accessed sidebar, input, button, overlay, and toast elements are queried once during startup in `initializeDOM()` and cached in module-scoped variables.
- **File**: `frontend/src/main.js` (L20–29, L90–134)
- **Function**: `initializeDOM()`
- **Code**: `sourceInput = document.getElementById('source-input');`
- **Simple explanation**: We look up all UI elements once at startup and store their references so we don't repeatedly query the DOM.

### Q4. How does sidebar tab switching work?
- **Answer**: Clicking any `.nav-tab` button removes `.active` from all `.nav-tab` and `.tab-pane` elements, adds `.active` to the clicked tab and the pane matching its `data-tab` attribute, and closes any open search suggestions.
- **File**: `frontend/src/main.js` (L139–149)
- **Function**: `setupEventHandlers()`
- **Code**: `const targetPaneId = tab.getAttribute('data-tab'); document.getElementById(targetPaneId).classList.add('active');`
- **Simple explanation**: Clicking a tab toggles the CSS `active` class between the four sidebar panels: Find Route, SOS Center, Live Track, and Settings.

### Q5. How is the sidebar collapsed and expanded?
- **Answer**: Clicking `#toggleSidebar` toggles the `collapsed` class on `#sidebar` and swaps the button icon between `fa-chevron-left` and `fa-chevron-right`.
- **File**: `frontend/src/main.js` (L152–162)
- **Function**: `setupEventHandlers()`
- **Code**: `sidebar.classList.toggle('collapsed');`
- **Simple explanation**: A single button toggles a CSS class on the sidebar to slide it open or closed and flips the arrow icon.

### Q6. How is address input debounced before calling the geocoding API?
- **Answer**: Both `#source-input` and `#dest-input` clear their previous `setTimeout` handle on every `input` event, hide suggestions if `query.trim().length < 2`, show a loading spinner, and wait `400ms` before calling `fetchGeocoding()`.
- **File**: `frontend/src/main.js` (L165–201)
- **Function**: `setupEventHandlers()`
- **Code**: `sourceTimeout = setTimeout(() => fetchGeocoding(query, 'source'), 400);`
- **Simple explanation**: We wait 400 milliseconds after the user stops typing before querying the search API so we don't flood the server on every keystroke.

### Q7. What happens when a user focuses an empty search input?
- **Answer**: If `value.trim().length < 2` on `focus`, `showRecentSearches(target)` reads up to 5 saved places from `localStorage` key `safepath_recent_searches` and displays them in the dropdown.
- **File**: `frontend/src/main.js` (L177–181, L353–378)
- **Function**: `showRecentSearches(target)`
- **Code**: `const recents = GeocodingService.getRecentSearches();`
- **Simple explanation**: Focusing an empty address box shows the user's last 5 searched locations stored in `localStorage`.

### Q8. How are search suggestions deduplicated and capped on the frontend?
- **Answer**: `fetchGeocoding()` uses a `Set` to filter out duplicate `display_name` values, takes at most 8 items (`unique.slice(0, 8)`), and truncates each label to its first 3 comma-separated parts.
- **File**: `frontend/src/main.js` (L397–416)
- **Function**: `fetchGeocoding(query, target)`
- **Code**: `const seen = new Set(); unique.slice(0, 8).forEach(...)`
- **Simple explanation**: Duplicate place names are removed with a `Set` and only the top 8 concise results are shown.

### Q9. How does the frontend cache geocoding queries?
- **Answer**: `GeocodingService` maintains an in-memory `Map` (`_queryCache`) with a 5-minute TTL (`300000 ms`) and a 200-entry cap (evicting the oldest key when full).
- **File**: `frontend/src/services/GeocodingService.js` (L5–25)
- **Function**: `_getFromCache(key)`, `_setCache(key, value)`
- **Code**: `if (_queryCache.size >= 200) { _queryCache.delete(_queryCache.keys().next().value); }`
- **Simple explanation**: Repeated searches in the same session are served instantly from a 200-item, 5-minute browser memory cache.

### Q10. How does the "Use Current Location" button work if GPS is denied?
- **Answer**: `LocationService.getCurrentLocation()` wraps `navigator.geolocation.getCurrentPosition` in a Promise. On rejection, `main.js` catches the error and places the source marker at the default fallback `[16.5062, 80.6480]` (`Benz Circle, Vijayawada`).
- **File**: `frontend/src/main.js` (L211–235), `frontend/src/services/LocationService.js` (L4–19)
- **Function**: `LocationService.getCurrentLocation()`
- **Code**: `const fallback = [16.5062, 80.6480];`
- **Simple explanation**: If the browser denies GPS access, the app gracefully falls back to Benz Circle, Vijayawada so the user can still test routing.

### Q11. How does clicking on the map set start and destination points?
- **Answer**: `handleMapClick(latlng)` checks `MapState.mapPickTarget === 'dest'` first; otherwise if `sourceCoords` is null it sets the source, and if `sourceCoords` is already set and `destCoords` is null it sets the destination, then triggers `reverseGeocode()`.
- **File**: `frontend/src/main.js` (L473–494)
- **Function**: `handleMapClick(latlng)`
- **Code**: `else if (!MapState.sourceCoords) { ... } else if (!MapState.destCoords) { ... }`
- **Simple explanation**: The first map click sets your starting point, the second sets your destination, and both automatically fetch the street name.

### Q12. What happens when a user drags a start or destination marker?
- **Answer**: `MarkerManager` fires the registered callback `handleMarkerDragged(type, latlng)`, which updates `MapState.sourceCoords` or `MapState.destCoords` and calls `reverseGeocode()` to update the input text.
- **File**: `frontend/src/main.js` (L496–505)
- **Function**: `handleMarkerDragged(type, latlng)`
- **Code**: `MarkerManager.registerMarkerMovedCallback(handleMarkerDragged);`
- **Simple explanation**: Dragging either pin updates its coordinates in state and refreshes the address text box via reverse geocoding.

### Q13. How are route cards rendered in the sidebar?
- **Answer**: `RouteCardComponent.render()` clears `#route-cards-list` and creates a `.route-card` div per route showing `route.name`, walking time, estimated car time (`duration / 5.5`), distance in km, and the `safetyScore%` badge.
- **File**: `frontend/src/components/RouteCardComponent.js` (L4–43)
- **Function**: `RouteCardComponent.render(routes, selectedRouteId, onCardClick)`
- **Code**: `const vehicleFormatted = formatDuration(Math.round(route.duration / 5.5));`
- **Simple explanation**: Each route card displays the route name, walking and driving times, distance, and color-coded safety percentage.

### Q14. How is the badge color class on a route card determined?
- **Answer**: `RouteCardComponent.render()` assigns `badge-danger` if `safetyScore < 50`, `badge-caution` if `safetyScore < 80`, and `badge-safe` for `80` and above.
- **File**: `frontend/src/components/RouteCardComponent.js` (L15–17)
- **Function**: `RouteCardComponent.render()`
- **Code**: `if (route.safetyScore < 50) scoreClass = "badge-danger"; else if (route.safetyScore < 80) scoreClass = "badge-caution";`
- **Simple explanation**: Scores below 50 are red, 50–79 are yellow/caution, and 80+ are green.

### Q15. How is the Safety Score Breakdown panel populated?
- **Answer**: `displaySafetyBreakdown(route)` sets the `#analysis-safety-level` pill (`<50` danger, `<80` caution, `>=80` safe) and calls `setFactor()` for each of the 5 factors (`lighting`, `crowd`, `police`, `transit`, `traffic`) to set its localized label, bar width `${score}%`, and bar color.
- **File**: `frontend/src/main.js` (L554–593)
- **Function**: `displaySafetyBreakdown(route)`
- **Code**: `bar.style.width = `${score}%`; bar.style.backgroundColor = getScoreColor(score);`
- **Simple explanation**: Each of the five safety bars has its width set directly to its 0–100 score and its label chosen by score threshold.

### Q16. What thresholds select the text labels in the Safety Breakdown?
- **Answer**: `setFactor()` in `displaySafetyBreakdown()` selects `highKey` when `score > 75`, `midKey` when `score > 50` (51–75), and `lowKey` when `score <= 50`.
- **File**: `frontend/src/main.js` (L578–586)
- **Function**: `setFactor()` inside `displaySafetyBreakdown()`
- **Code**: `score > 75 ? getTranslation(highKey, lang) : score > 50 ? getTranslation(midKey, lang) : getTranslation(lowKey, lang)`
- **Simple explanation**: Factor labels switch at 50 and 75—above 75 is high, 51–75 is moderate, and 50 or below is low.

### Q17. What threshold inconsistency exists between breakdown labels and bar colors?
- **Answer**: `setFactor()` uses `> 75` and `> 50` for text labels, while `getScoreColor()` uses `> 75` and `> 45` for bar colors, and `RouteCardComponent` uses `< 50` and `< 80` for badges.
- **File**: `frontend/src/main.js` (L581, L595–599), `frontend/src/components/RouteCardComponent.js` (L16–17)
- **Function**: `displaySafetyBreakdown()`, `getScoreColor()`
- **Code**: `if (score > 75) return 'var(--color-safe)'; if (score > 45) return 'var(--color-caution)';`
- **Simple explanation**: A score of 48 shows a red "low" text label (`<=50`) but a yellow caution progress bar (`>45`).

### Q18. How is frontend application state organized?
- **Answer**: State is split into 5 plain exported objects in `State.js`: `AppState`, `MapState`, `RouteState`, `JourneyState`, and `SOSState`.
- **File**: `frontend/src/state/State.js` (L1–53)
- **Function**: Module exports
- **Code**: `export const MapState = { mapInstance: null, sourceCoords: null, ... };`
- **Simple explanation**: Instead of a heavy state library, the app uses five lightweight ES6 state objects grouped by domain.

### Q19. How does multi-language translation (`i18n`) work on the frontend?
- **Answer**: `translatePage(lang)` updates `AppState.currentLanguage`, queries all `[data-i18n]` elements, and sets either `placeholder` (for `<input>`/`<textarea>`) or `textContent` from the `translations[lang]` dictionary.
- **File**: `frontend/src/i18n/i18n.js` (L1–535), `frontend/src/main.js` (L59–80)
- **Function**: `translatePage(lang)`
- **Code**: `document.querySelectorAll('[data-i18n]').forEach(...)`
- **Simple explanation**: Switching the language dropdown swaps every `data-i18n` element's text or placeholder from a 5-language dictionary.

### Q20. Which languages are supported in `i18n.js` vs `faqData.js`?
- **Answer**: `i18n.js` and `index.html` support 5 languages (`en` English, `hi` Hindi, `ta` Tamil, `kn` Kannada, `te` Telugu), whereas `faqData.js` (L44) erroneously states only 3 languages are supported.
- **File**: `frontend/src/i18n/i18n.js`, `frontend/index.html` (L37–43), `frontend/src/chat/faqData.js` (L44)
- **Function**: `translations` object
- **Code**: `<option value="ta">தமிழ்</option><option value="kn">ಕನ್ನಡ</option>`
- **Simple explanation**: The app actually supports five Indian languages in code, though the FAQ text hasn't been updated from three.

### Q21. Why does `main.js` re-render route cards and contacts after changing language?
- **Answer**: Dynamic elements like route cards, safety breakdown labels, contacts, and SOS history are generated in JS rather than static HTML `data-i18n` tags, so the `change` handler re-renders them in the newly selected language.
- **File**: `frontend/src/main.js` (L65–72)
- **Function**: `language-select` `change` listener
- **Code**: `if (RouteState.routes.length > 0) { renderRouteCards(RouteState.routes); ... }`
- **Simple explanation**: Dynamically generated cards and breakdown labels aren't static HTML, so we re-render them immediately when the language changes.

### Q22. How is the FAQ Chatbot mounted without modifying `index.html` markup?
- **Answer**: `mount()` in `ChatWidget.js` creates a `<div id="sp-chat-root">`, injects the floating action button (`#sp-chat-fab`) and chat dialog (`#sp-chat-window`) into `document.body`, caches refs, and binds click events.
- **File**: `frontend/src/chat/ChatWidget.js` (L27–93)
- **Function**: `mount()`, `injectHTML()`
- **Code**: `document.body.appendChild(el);`
- **Simple explanation**: The chat widget is self-contained and dynamically appends its floating button and popup window to `document.body` on startup.

### Q23. Does the FAQ Chatbot use an LLM or AI model?
- **Answer**: No. Comments in both `ChatWidget.js` and `ChatController.js` explicitly state "No WebLLM. No AI. No GPU. Pure structured FAQ navigation." It navigates a static 3-level tree in `FAQ_CATEGORIES`.
- **File**: `frontend/src/chat/ChatWidget.js` (L9), `frontend/src/chat/ChatController.js` (L4–5), `frontend/src/chat/faqData.js` (L15)
- **Function**: `goToMenu()`, `goToSubquestions()`, `showAnswer()`
- **Code**: `FAQ_CATEGORIES.forEach(cat => ...)`
- **Simple explanation**: The chatbot is a fast, zero-AI, 3-level menu navigator backed by a local JavaScript FAQ data file.

### Q24. How does the chatbot format answers and prevent HTML injection in user questions?
- **Answer**: User questions use `bubble.textContent = item.text`, while FAQ answers pass through `formatAnswer()` which escapes `&`, `<`, `>`, converts `**bold**` to `<strong>`, `• ` bullets to `<ul><li>`, and newlines to `<br>`/`<p>`.
- **File**: `frontend/src/chat/ChatWidget.js` (L325–347)
- **Function**: `renderHistory()`, `formatAnswer(text)`
- **Code**: `.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')`
- **Simple explanation**: It escapes HTML characters before turning markdown-style bolding and bullets into safe HTML tags.

### Q25. How does the Customer Support form in the chatbot validate and submit tickets?
- **Answer**: `submitSupportRequest()` checks non-empty `name`, `email` (regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`), `subject`, and `description`, then sends a `POST /api/v1/support` request and returns `{ ok, ticketId, message }`.
- **File**: `frontend/src/chat/ChatController.js` (L17–57)
- **Function**: `submitSupportRequest({ name, email, subject, description })`
- **Code**: `const response = await fetch('/api/v1/support', { method: 'POST', ... });`
- **Simple explanation**: It validates all four fields client-side and posts them to `/api/v1/support` to generate a ticket ID.

### Q26. How are emergency contacts validated and stored?
- **Answer**: The Settings form validates `contact-phone` against the Indian mobile regex `/^[6-9]\d{9}$/` (both HTML `pattern` and JS check in `main.js`), and `SOSController` stores the array as JSON under `localStorage` key `safepath_contacts`.
- **File**: `frontend/src/main.js` (L294–302), `frontend/src/sos/SOSController.js` (L40–56)
- **Function**: `SOSController.addContact(name, phone)`
- **Code**: `const indianPhonePattern = /^[6-9]\d{9}$/;`
- **Simple explanation**: Contacts must have a 10-digit Indian mobile number starting with 6–9 and are saved in `localStorage`.

### Q27. What default emergency contacts are seeded on first load?
- **Answer**: `SOSController.initContacts()` seeds `DEFAULT_CONTACTS` from `constants.js`: `Mom` (`9876543210`), `Local Security Office` (`6123456789`), `National Emergency / ERSS` (`100`), and `Women Helpline` (`181`).
- **File**: `frontend/src/config/constants.js` (L3–8), `frontend/src/sos/SOSController.js` (L5–38)
- **Function**: `SOSController.initContacts()`
- **Code**: `if (!existing || !existing.includes("Mom")) { localStorage.setItem('safepath_contacts', JSON.stringify(DEFAULT_CONTACTS)); }`
- **Simple explanation**: On first visit, the app pre-populates four default contacts including Mom, Security Office, 100, and 181.

### Q28. How does the SOS countdown beep work?
- **Answer**: `playCountdownBeep(440, 0.1)` creates a temporary `AudioContext`, plays a `440 Hz` tone at `0.15` gain for `0.1s`, and closes the temporary context `100ms` later.
- **File**: `frontend/src/sos/SOSController.js` (L58–74, L163–180)
- **Function**: `SOSController.playCountdownBeep(frequency, duration)`
- **Code**: `osc.frequency.setValueAtTime(frequency, tempCtx.currentTime); setTimeout(() => tempCtx.close(), duration * 1000 + 100);`
- **Simple explanation**: Each countdown second triggers a short 440 Hz beep using a temporary Web Audio oscillator.

### Q29. What happens when the SOS countdown completes?
- **Answer**: `triggerActiveSOS()` hides `#sos-overlay`, shows `#sos-active-overlay`, starts the siren, displays the user's coordinates, lists all contacts as "Alert SMS dispatched", logs the incident to `safepath_sos_logs` (capped at 10), and shows a toast.
- **File**: `frontend/src/main.js` (L851–882), `frontend/src/sos/SOSController.js` (L146–157)
- **Function**: `triggerActiveSOS()`, `SOSController.logSOSAlert()`
- **Code**: `localStorage.setItem('safepath_sos_logs', JSON.stringify(logs.slice(0, 10)));`
- **Simple explanation**: When the timer hits zero, the active SOS screen appears, the siren starts, and the alert is logged locally.

### Q30. Does the "Press and Hold" SOS button actually require pressing and holding?
- **Answer**: No. Although `index.html` L190 labels it `"Press and Hold"`, `main.js` L268 attaches a standard `click` listener (`btnSosTrigger.addEventListener('click', activateSOSOverlay)`), so a single tap triggers the 3-second countdown immediately.
- **File**: `frontend/index.html` (L188–191), `frontend/src/main.js` (L268)
- **Function**: `setupEventHandlers()`
- **Code**: `if (btnSosTrigger) btnSosTrigger.addEventListener('click', activateSOSOverlay);`
- **Simple explanation**: Despite the "Press and Hold" label, the button currently triggers on a normal click, relying on the 3-second countdown to prevent accidents.

### Q31. How does the Mute Siren button toggle audio?
- **Answer**: Clicking `#btn-mute-siren` calls `SOSController.toggleSirenMute()`, which flips `SOSState.isSirenMuted` and either calls `stopEmergencySiren()` or `startEmergencySiren()`, then updates the button icon and text.
- **File**: `frontend/src/main.js` (L271–279), `frontend/src/sos/SOSController.js` (L136–144)
- **Function**: `SOSController.toggleSirenMute()`
- **Code**: `if (SOSState.isSirenMuted) this.stopEmergencySiren(); else this.startEmergencySiren();`
- **Simple explanation**: Muting stops and disconnects the Web Audio oscillator while keeping the SOS active screen open.

### Q32. How does `stopEmergencySiren()` clean up Web Audio resources?
- **Answer**: It clears `SOSState.sirenInterval`, calls `oscillator.stop()` and `oscillator.disconnect()`, disconnects `gainNode`, and nulls both references.
- **File**: `frontend/src/sos/SOSController.js` (L118–134)
- **Function**: `SOSController.stopEmergencySiren()`
- **Code**: `SOSState.oscillator.stop(); SOSState.oscillator.disconnect(); SOSState.gainNode.disconnect();`
- **Simple explanation**: It stops the interval timer and disconnects both the oscillator and gain node to prevent memory or audio leaks.

### Q33. How are SOS incident logs stored and displayed?
- **Answer**: `logSOSAlert()` unshifts `{ id, timestamp, coords, address }` into `localStorage` (`safepath_sos_logs`, max 10 entries), and `HistoryComponent.render()` renders them into `#sos-history-log`.
- **File**: `frontend/src/sos/SOSController.js` (L146–161), `frontend/src/main.js` (L901–904)
- **Function**: `SOSController.logSOSAlert()`, `renderSOSHistoryList()`
- **Code**: `logs.unshift(newLog); localStorage.setItem('safepath_sos_logs', JSON.stringify(logs.slice(0, 10)));`
- **Simple explanation**: Up to 10 recent SOS triggers with timestamps and coordinates are saved in `localStorage` and shown in the SOS Center tab.

### Q34. How does the app resume an active journey after a page refresh?
- **Answer**: On startup, `checkActiveJourneyToResume()` reads `safepath_active_journey` from `localStorage`. If valid, it restores `RouteState`, markers, and safety layers, switches to `tracking-tab`, and resumes `JourneyController.start()` at `currentCoordsIndex`.
- **File**: `frontend/src/main.js` (L664–717)
- **Function**: `checkActiveJourneyToResume()`
- **Code**: `const activeStr = localStorage.getItem('safepath_active_journey');`
- **Simple explanation**: The active journey index is saved in `localStorage` on every step so refreshing the page picks up right where you left off.

### Q35. How does `JourneyController.start()` simulate live movement?
- **Answer**: It interpolates `route.coordinates` into ~25 steps (`interpolateCoordinates(route.coordinates, 25)`), places a walking marker, and runs a `setInterval` every `300000 / coordinates.length` ms (~12s) to advance the marker, recenter every 3 steps, and update ETA/distance.
- **File**: `frontend/src/tracking/JourneyController.js` (L28–49, L52–133)
- **Function**: `JourneyController.start()`, `interpolateCoordinates()`
- **Code**: `const stepDuration = Math.round(300000 / coordinates.length);`
- **Simple explanation**: It divides the route into 25 interpolated points and moves the user's blue marker along them over a 5-minute simulated walk.

### Q36. How are proximity alerts triggered during a simulated journey?
- **Answer**: On each step, `checkProximityMilestones()` measures Haversine distance to `police` (`<100m`), `lighting` (`<80m`), and `transit` (`<80m`) fixtures. Each fixture sets a temporary `triggered = true` flag with a 40–60s cooldown timeout.
- **File**: `frontend/src/tracking/JourneyController.js` (L151–181)
- **Function**: `JourneyController.checkProximityMilestones()`
- **Code**: `if (dist < 100 && !station.triggered) { station.triggered = true; onAlert(...); setTimeout(() => { station.triggered = false; }, 60000); }`
- **Simple explanation**: As the simulated marker passes within 80–100m of police, lights, or transit stops, it fires a feed alert with a 40–60 second cooldown.

### Q37. How does "Share Live Link" copy the URL to the clipboard?
- **Answer**: `shareLiveJourneyLink()` calls `ShareService.shareJourney()`, builds `window.location.origin + trackingInfo.url`, and uses `navigator.clipboard.writeText()` with a hidden `<textarea>` + `document.execCommand('copy')` fallback.
- **File**: `frontend/src/main.js` (L798–828)
- **Function**: `shareLiveJourneyLink()`
- **Code**: `await navigator.clipboard.writeText(absoluteUrl);`
- **Simple explanation**: It posts the route to the backend to get a tracking URL and copies it using the modern Clipboard API with a textarea fallback.

### Q38. What does Spectator Mode do when `?tripId=...` is in the URL?
- **Answer**: `checkUrlParameters()` fetches the journey from `GET /api/v1/journeys/:id`, populates safety zones and routes, disables `#btn-find-routes`, `#btn-clear-routes`, and `.search-section` pointer events, and starts local journey playback.
- **File**: `frontend/src/main.js` (L620–661)
- **Function**: `checkUrlParameters()`
- **Code**: `const tripId = params.get('tripId'); ShareService.getSharedJourney(tripId)`
- **Simple explanation**: Opening a shared link locks the search controls and plays back the shared route in spectator mode.

### Q39. How does `Clear Map` reset the application state?
- **Answer**: `resetRoutingState()` clears search markers (`MarkerManager.clearSearchMarkers()`), resets `RouteController` and `MapState` source/dest fields, clears inputs, and hides `#results-section` and `#safety-analysis-details`.
- **File**: `frontend/src/main.js` (L601–617)
- **Function**: `resetRoutingState()`
- **Code**: `MarkerManager.clearSearchMarkers(); RouteController.reset();`
- **Simple explanation**: It wipes all markers, polylines, inputs, and result panels back to a clean slate.

### Q40. How do the Settings layer toggles show/hide map overlays?
- **Answer**: Checkboxes `#toggle-heatmap`, `#toggle-lighting`, and `#toggle-police` call `LayerManager.toggleLayer(name, checked)`, which calls `mapInstance.addLayer()` or `removeLayer()` on `crowdLayer`, `lightingLayer`, or `policeLayer`.
- **File**: `frontend/src/main.js` (L319–326), `frontend/src/map/LayerManager.js` (L4–18)
- **Function**: `LayerManager.toggleLayer(layerName, visible)`
- **Code**: `if (visible) MapState.mapInstance.addLayer(MapState.crowdLayer); else MapState.mapInstance.removeLayer(MapState.crowdLayer);`
- **Simple explanation**: Each Settings switch adds or removes its corresponding Leaflet `LayerGroup` from the map.

### Q41. What happens when the "Google Maps style" toggle is switched?
- **Answer**: `#toggle-google-tiles` calls `MapManager.setTileStyle('google' | 'dark')`, which swaps `MapState.tileLayer.setUrl(...)` between Google's `mt1.google.com/vt/lyrs=m` tiles and OpenStreetMap's `tile.openstreetmap.org` tiles.
- **File**: `frontend/src/main.js` (L327–332), `frontend/src/map/MapManager.js` (L47–58)
- **Function**: `MapManager.setTileStyle(styleName)`
- **Code**: `MapState.tileLayer.setUrl('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}');`
- **Simple explanation**: It dynamically swaps the Leaflet tile URL between OpenStreetMap and Google Maps street tiles.

### Q42. How does `RouteController.findRoutes()` coordinate routing and safety layers?
- **Answer**: It awaits `RoutingService.getRoutes(source, destination)`, then fetches safety zones for `routes[0].coordinates` via `RoutingService.getSafetyZones()`, populates map layers, selects `routes[0].id`, draws all polylines, and fits the map bounds.
- **File**: `frontend/src/routing/RouteController.js` (L7–34)
- **Function**: `RouteController.findRoutes(source, destination, onRouteSelected)`
- **Code**: `const safetyData = await RoutingService.getSafetyZones(routes[0].coordinates);`
- **Simple explanation**: It fetches the routes first, then fetches safety markers around the safest route, draws everything on the map, and zooms to fit.

### Q43. How does `RouteRenderer.drawRoutes()` visually distinguish the selected route?
- **Answer**: The selected route is drawn with `weight: 6`, `opacity: 0.9`, `color: route.color`, and `polyline.bringToFront()`, while unselected routes use `weight: 4`, `opacity: 0.45`, and muted gray `#64748b`.
- **File**: `frontend/src/routing/RouteRenderer.js` (L4–32)
- **Function**: `RouteRenderer.drawRoutes()`
- **Code**: `const weight = isSelected ? 6 : 4; const opacity = isSelected ? 0.9 : 0.45;`
- **Simple explanation**: The active route is thicker, brighter, and brought to the front, while alternatives are thinner and semi-transparent gray.

### Q44. How does clicking a polyline on the map select that route?
- **Answer**: Each Leaflet polyline binds `polyline.on('click', () => onRouteSelectCallback(route.id))`, which calls `selectRoute(routeId)` in `main.js` to redraw routes and update the Safety Breakdown and cards.
- **File**: `frontend/src/routing/RouteRenderer.js` (L22–26), `frontend/src/main.js` (L546–552)
- **Function**: `RouteRenderer.drawRoutes()`, `selectRoute(routeId)`
- **Code**: `polyline.on('click', () => { if (onRouteSelectCallback) onRouteSelectCallback(route.id); });`
- **Simple explanation**: Clicking any route line on the map triggers the same selection callback as clicking its sidebar card.

### Q45. How are `tel:` emergency call links implemented in the SOS Center?
- **Answer**: Four `<a href="tel:...">` cards in `#sos-tab` link directly to `tel:100` (Police/ERSS), `tel:181` (Women Helpline), `tel:108` (Ambulance), and `tel:101` (Fire Services).
- **File**: `frontend/index.html` (L202–219)
- **Function**: Static HTML anchor tags
- **Code**: `<a href="tel:100" class="emergency-call-card call-police">`
- **Simple explanation**: They use standard `tel:` hyperlinks so mobile browsers can dial Indian emergency numbers in one tap.

### Q46. How does `formatDuration()` format route and ETA times?
- **Answer**: It rounds seconds to minutes (`Math.round(durationSecs / 60)`); under 60 minutes it returns `${durationMins} min`, otherwise `${hrs} hr ${mins} min`.
- **File**: `frontend/src/tracking/JourneyController.js` (L18–26)
- **Function**: `formatDuration(durationSecs)`
- **Code**: `return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;`
- **Simple explanation**: It converts raw seconds into human-readable minutes or hours-and-minutes strings.

### Q47. How does `GeocodingService.reverse()` handle coordinate precision in its cache key?
- **Answer**: It formats both latitude and longitude to 5 decimal places (`parseFloat(lat).toFixed(5)`), prefixing with `rev:`, so nearby clicks within ~1.1 meters hit the same cache entry.
- **File**: `frontend/src/services/GeocodingService.js` (L56–58)
- **Function**: `GeocodingService.reverse(lat, lon)`
- **Code**: ``const cacheKey = `rev:${parseFloat(lat).toFixed(5)},${parseFloat(lon).toFixed(5)}`;``
- **Simple explanation**: Coordinates are rounded to 5 decimal places (~1m precision) for caching reverse-geocode lookups.

### Q48. What happens if the user clicks outside the search suggestion dropdowns?
- **Answer**: A document-level `click` listener checks `if (!e.target.closest('.input-group')) closeAllSuggestions()` to hide both `#source-suggestions` and `#dest-suggestions`.
- **File**: `frontend/src/main.js` (L204–208)
- **Function**: `setupEventHandlers()`
- **Code**: `if (!e.target.closest('.input-group')) { closeAllSuggestions(); }`
- **Simple explanation**: Clicking anywhere outside the search input boxes automatically dismisses the suggestion dropdowns.

### Q49. How does `frontend/package.json` configure development and build scripts?
- **Answer**: It uses Vite 5.2.11 with `dev` (`vite --port 5173`), `build` (`vite build`), and `preview` (`vite preview`).
- **File**: `frontend/package.json` (L6–10)
- **Function**: npm scripts
- **Code**: `"dev": "vite --port 5173", "build": "vite build"`
- **Simple explanation**: Vite serves the frontend on port 5173 in development and bundles it into `frontend/dist` for production.

### Q50. Why does `LayerManager.populateSafetyLayers()` bundle transit markers into `lightingLayer`?
- **Answer**: In `LayerManager.js` L70, transit bus-stop markers call `.addTo(MapState.lightingLayer)` instead of a separate `transitLayer`, so toggling "Show Well-Lit Corridors" in Settings toggles both lights and transit stops together.
- **File**: `frontend/src/map/LayerManager.js` (L59–71)
- **Function**: `LayerManager.populateSafetyLayers(safetyData)`
- **Code**: `.addTo(MapState.lightingLayer); // Bundled under lighting layer`
- **Simple explanation**: Transit markers were intentionally grouped into `lightingLayer` because there is no separate transit toggle in Settings.

---

## Section 2: Backend & API Questions (Q51–Q100)

### Q51. [PRIORITY] What happens to shared journeys if the server restarts?
- **Answer**: All shared journeys are lost immediately. `sharingService.js` stores trips in an in-memory JavaScript `Map` (`const activeTrips = new Map()`), so any server restart wipes all `TRK-XXXXXX` entries and subsequent `GET /api/v1/journeys/:id` requests return HTTP `404`.
- **File**: `backend/src/services/sharingService.js` (L4, L12–25)
- **Function**: `registerSharedJourney()`, `getSharedJourney()`
- **Code**: `const activeTrips = new Map();`
- **Simple explanation**: Shared trips live only in server RAM inside a `Map`, so restarting the server erases every active share link.

### Q52. How does the Express server serve both the API and the frontend?
- **Answer**: `server.js` mounts `/api/v1` via `apiRouter`, checks if `frontend/dist` exists (falling back to `frontend/`), serves it with `express.static`, and provides `/spectator` and `*` catch-all routes returning `index.html`.
- **File**: `backend/src/server.js` (L28–59)
- **Function**: Express app setup
- **Code**: `const staticPath = fs.existsSync(distPath) ? distPath : devPath; app.use(express.static(staticPath));`
- **Simple explanation**: Express serves the built frontend (or raw source in dev) as static files alongside the `/api/v1` JSON endpoints.

### Q53. What middleware stack is registered in `server.js`?
- **Answer**: In order: `cors(...)`, `express.json({ limit: '512kb' })`, `express.urlencoded({ extended: true })`, `morgan('dev')`, static file middleware, `/api/v1` router, SPA fallback routes, and `errorHandler` last.
- **File**: `backend/src/server.js` (L18–62)
- **Function**: `app.use(...)` chain
- **Code**: `app.use(express.json({ limit: '512kb' })); app.use(morgan('dev'));`
- **Simple explanation**: Every request passes through CORS, a 512 KB JSON body parser, Morgan logging, static/API routing, and a global error handler.

### Q54. How is CORS configured on the backend?
- **Answer**: `cors` middleware uses `origin: process.env.CORS_ORIGIN || '*'`, allowing `GET`, `POST`, `OPTIONS` and headers `Content-Type`, `Authorization`. Both `.env` and `.env.example` set `CORS_ORIGIN=*`.
- **File**: `backend/src/server.js` (L18–22), `backend/.env` (L4)
- **Function**: `cors(...)` config
- **Code**: `origin: process.env.CORS_ORIGIN || '*', methods: ['GET', 'POST', 'OPTIONS']`
- **Simple explanation**: CORS currently defaults to wildcard `*`, meaning any website can call the API unless restricted in `.env`.

### Q55. List all 8 endpoints exposed under `/api/v1` (plus `/health` and `/spectator`).
- **Answer**: `GET /api/v1/health`, `GET /api/v1/geocode/search`, `GET /api/v1/geocode/reverse`, `POST /api/v1/routes`, `POST /api/v1/safety/zones`, `POST /api/v1/journeys/share`, `GET /api/v1/journeys/:id`, and `POST /api/v1/support` (plus `/health` redirect and `/spectator` HTML route in `server.js`).
- **File**: `backend/src/routes/api.js` (L11–53), `backend/src/server.js` (L42–49)
- **Function**: Express `Router`
- **Code**: `router.post('/routes', validateBodyParams(['source', 'destination']), routingController.getRoutes);`
- **Simple explanation**: The backend exposes 8 REST endpoints under `/api/v1` covering health, geocoding, routing, safety zones, sharing, and support.

### Q56. What does `GET /api/v1/health` return?
- **Answer**: It returns `{ status: 'success', data: { status: 'healthy', timestamp, uptimeSeconds: Math.floor(process.uptime()), environment } }`.
- **File**: `backend/src/routes/api.js` (L11–21)
- **Function**: `/health` route handler
- **Code**: `uptimeSeconds: Math.floor(process.uptime())`
- **Simple explanation**: The health endpoint reports server uptime, timestamp, and current Node environment.

### Q57. How does `validateQueryParams` avoid rejecting `lat=0` or `lon=0`?
- **Answer**: It checks `req.query[param] === undefined || req.query[param] === ''` instead of a truthy check like `!req.query[param]`, so numeric `0` or `'0'` passes.
- **File**: `backend/src/middleware/validator.js` (L7–20)
- **Function**: `validateQueryParams(requiredParams)`
- **Code**: `param => req.query[param] === undefined || req.query[param] === ''`
- **Simple explanation**: It uses strict `undefined` and empty-string checks so zero-degree coordinates are not mistakenly rejected as missing.

### Q58. How does `validateBodyParams` validate POST request bodies?
- **Answer**: It checks `req.body[param] === undefined || req.body[param] === null` for each required key and returns HTTP `400` with the missing parameter names if any fail.
- **File**: `backend/src/middleware/validator.js` (L22–35)
- **Function**: `validateBodyParams(requiredParams)`
- **Code**: `param => req.body[param] === undefined || req.body[param] === null`
- **Simple explanation**: It ensures required JSON body fields are present and non-null, returning a 400 error listing any missing fields.

### Q59. How does the global `errorHandler` middleware protect production error details?
- **Answer**: When `statusCode === 500` and `NODE_ENV === 'production'`, it replaces `err.message` with `'An unexpected error occurred. Please try again.'`; otherwise it returns `err.message`.
- **File**: `backend/src/middleware/errorHandler.js` (L3–19)
- **Function**: `errorHandler(err, req, res, next)`
- **Code**: `const responseMessage = statusCode === 500 && process.env.NODE_ENV === 'production' ? ... : message;`
- **Simple explanation**: Internal 500 error messages are hidden in production so stack or system details never leak to clients.

### Q60. How does `backend/src/config/config.js` load environment variables?
- **Answer**: It calls `dotenv.config()` and exports `config` with defaults: `port: 5000`, `env: 'development'`, `clientUrl: 'http://localhost:5173'`, `osrmBaseUrl: 'https://router.projectosrm.org'`, `nominatimBaseUrl: 'https://nominatim.openstreetmap.org'`.
- **File**: `backend/src/config/config.js` (L1–10)
- **Function**: `dotenv.config()`
- **Code**: `osrmBaseUrl: process.env.OSRM_BASE_URL || 'https://router.projectosrm.org'`
- **Simple explanation**: It reads `.env` via `dotenv` and provides fallback defaults for port, environment, OSRM, and Nominatim URLs.

### Q61. Why does `geocodeService.js` send a custom `User-Agent` header to Nominatim?
- **Answer**: OpenStreetMap Nominatim's Usage Policy requires a valid identifying `User-Agent` header (or requests get blocked/throttled). `NOMINATIM_HEADERS` sets `'User-Agent': 'SafeRouteNavigator/1.0 (educational project; contact: support@saferoute.local)'`.
- **File**: `backend/src/services/geocodeService.js` (L8–13)
- **Function**: `NOMINATIM_HEADERS` constant
- **Code**: `'User-Agent': 'SafeRouteNavigator/1.0 (educational project; contact: support@saferoute.local)'`
- **Simple explanation**: Nominatim blocks generic requests, so the backend proxy attaches a custom `User-Agent` identifying the project.

### Q62. What query parameters does `searchAddress()` pass to Nominatim `/search`?
- **Answer**: It passes `q`, `format: 'jsonv2'`, `limit: '10'`, `addressdetails: '1'`, and `'accept-language': 'en'`.
- **File**: `backend/src/services/geocodeService.js` (L36–44)
- **Function**: `searchAddress(query)`
- **Code**: `new URLSearchParams({ q: trimmed, format: 'jsonv2', limit: '10', addressdetails: '1', 'accept-language': 'en' })`
- **Simple explanation**: It queries Nominatim in `jsonv2` format asking for up to 10 English results with full address details.

### Q63. How long does `geocodeService.js` cache search and reverse results?
- **Answer**: Both `searchAddress()` and `reverseGeocode()` cache results in `cacheService` for `CACHE_TTL_MS = 3600 * 1000` (1 hour), keyed by `search:<lowercase_query>` and `reverse:<lat.toFixed(5)>,<lon.toFixed(5)>`.
- **File**: `backend/src/services/geocodeService.js` (L5, L28, L133)
- **Function**: `searchAddress()`, `reverseGeocode()`
- **Code**: `const CACHE_TTL_MS = 3600 * 1000;`
- **Simple explanation**: Geocoding responses are cached on the server for 1 hour to reduce repeated calls to Nominatim.

### Q64. How does `geocodeService.js` handle Nominatim timeouts and HTTP 429 rate limits?
- **Answer**: It uses an `AbortController` with a `10000ms` (10s) timeout. In `searchAddress()`, HTTP `429` throws a `429` error and timeout throws `504`. In `reverseGeocode()`, timeouts or network errors gracefully return the raw coordinate string instead of crashing.
- **File**: `backend/src/services/geocodeService.js` (L48–111, L152–212)
- **Function**: `searchAddress()`, `reverseGeocode()`
- **Code**: `if (response.status === 429) { err.statusCode = 429; throw err; }`
- **Simple explanation**: Searches enforce a 10-second timeout and surface 429 rate limits, while reverse geocoding falls back to showing raw coordinates on failure.

### Q65. What happens when Nominatim `/reverse` returns HTTP 404 (e.g., over ocean)?
- **Answer**: `reverseGeocode()` catches `response.status === 404` and returns `{ display_name: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, address: {} }`.
- **File**: `backend/src/services/geocodeService.js` (L172–175)
- **Function**: `reverseGeocode(lat, lon)`
- **Code**: `if (response.status === 404) return { display_name: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, address: {} };`
- **Simple explanation**: If the user clicks an unmapped spot like water, it gracefully displays the formatted lat/lon coordinates.

### Q66. How does `CacheService` prevent unbounded memory growth?
- **Answer**: `cacheService.set()` checks `if (this.cache.size >= 1000)` and deletes the oldest inserted key (`this.cache.keys().next().value`) before adding the new entry.
- **File**: `backend/src/services/cacheService.js` (L34–43)
- **Function**: `CacheService.set(key, value, ttlMs)`
- **Code**: `if (this.cache.size >= 1000) { const firstKey = this.cache.keys().next().value; this.cache.delete(firstKey); }`
- **Simple explanation**: The server cache caps at 1,000 items using FIFO eviction of the oldest key.

### Q67. How does `CacheService.get()` handle expired entries?
- **Answer**: It performs lazy expiration: on `get(key)`, if `Date.now() > entry.expiry`, it deletes the key from the `Map` and returns `null`.
- **File**: `backend/src/services/cacheService.js` (L13–26)
- **Function**: `CacheService.get(key)`
- **Code**: `if (Date.now() > entry.expiry) { this.cache.delete(key); return null; }`
- **Simple explanation**: Entries are checked for expiration when read and deleted on the spot if past their TTL.

### Q68. What cache TTLs does `routingService.js` use?
- **Answer**: Successful OSRM routes are cached for `300000 ms` (5 minutes), whereas fallback simulated routes (`getFallbackRoutes`) are cached for only `30000 ms` (30 seconds).
- **File**: `backend/src/services/routingService.js` (L6, L78, L85)
- **Function**: `calculateRoutes(sourceCoords, destCoords)`
- **Code**: `cacheService.set(cacheKey, fallback, 30000);`
- **Simple explanation**: Real routes are cached for 5 minutes, while offline fallback routes expire after 30 seconds so the app retries OSRM quickly.

### Q69. How does `routingController.getRoutes` validate coordinates before calling `routingService`?
- **Answer**: It checks that `source` and `destination` exist, are 2-element arrays, and `parseFloat` produces non-`NaN` numbers; `routingService.calculateRoutes()` additionally checks lat `[-90, 90]` and lng `[-180, 180]`.
- **File**: `backend/src/controllers/routingController.js` (L7–31), `backend/src/services/routingService.js` (L20–26)
- **Function**: `getRoutes()`, `calculateRoutes()`
- **Code**: `sLat < -90 || sLat > 90 || sLng < -180 || sLng > 180`
- **Simple explanation**: The controller checks array shape and numeric types, and the service enforces valid latitude/longitude bounds.

### Q70. What happens in `POST /api/v1/safety/zones`?
- **Answer**: `safetyController.getSafetyZones()` checks `Array.isArray(coordinates)`, calls `getSafetyDataForRoute(coordinates)`, and returns `{ status: 'success', data: safetyData }`.
- **File**: `backend/src/controllers/safetyController.js` (L3–19)
- **Function**: `getSafetyZones(req, res, next)`
- **Code**: `const safetyData = getSafetyDataForRoute(coordinates);`
- **Simple explanation**: It accepts a route's coordinate array and returns the police, lighting, transit, crowd, and risk fixtures for that area.

### Q71. What validation gap exists on `POST /api/v1/safety/zones`?
- **Answer**: `api.js` L31 does not attach `validateBodyParams(['coordinates'])`, and `safetyController.js` only checks `Array.isArray(coordinates)`—it does not verify non-empty elements or valid `[lat, lng]` numbers.
- **File**: `backend/src/routes/api.js` (L31), `backend/src/controllers/safetyController.js` (L7)
- **Function**: `getSafetyZones()`
- **Code**: `if (!Array.isArray(coordinates))`
- **Simple explanation**: Passing an empty array or malformed items passes controller validation and silently falls back to Vijayawada data.

### Q72. How are shared trip IDs generated in `sharingService.js`?
- **Answer**: `registerSharedJourney()` generates a 6-character uppercase base-36 random string (`Math.random().toString(36).substring(2, 8).toUpperCase()`) prefixed with `TRK-`.
- **File**: `backend/src/services/sharingService.js` (L6–9)
- **Function**: `registerSharedJourney(routeId, routes)`
- **Code**: ``const id = `TRK-${tripId}`;``
- **Simple explanation**: Each shared trip gets a short random ID like `TRK-A9F2K1` stored in memory.

### Q73. What does `POST /api/v1/support` actually do with submitted tickets?
- **Answer**: It validates email format (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`), logs `[SUPPORT] New request from ...` via `console.log`, and returns a timestamp-based `ticketId` (`SP-...`) without saving anything to a database or sending an email.
- **File**: `backend/src/routes/api.js` (L38–53)
- **Function**: `/support` route handler
- **Code**: `ticketId: `SP-${Date.now().toString(36).toUpperCase()}``
- **Simple explanation**: Support tickets are logged to the server console and given a generated ticket ID, but not persisted to a database.

### Q74. Why does `routingService.js` use `AbortSignal.timeout(6000)`?
- **Answer**: It caps OSRM network requests at 6 seconds so that if the external OSRM server hangs, the backend catches the timeout and immediately returns `getFallbackRoutes()` instead of leaving the user waiting.
- **File**: `backend/src/services/routingService.js` (L42–44)
- **Function**: `calculateRoutes()`
- **Code**: `const response = await fetch(url, { signal: AbortSignal.timeout(6000) });`
- **Simple explanation**: A 6-second timeout ensures slow external routing servers never stall the app—it switches to fallback routes after 6 seconds.

### Q75. What is the `limit` on JSON request bodies in `server.js`, and why does it matter?
- **Answer**: `express.json({ limit: '512kb' })` raises the default 100 KB limit to 512 KB because `POST /api/v1/routes` responses and `POST /api/v1/journeys/share` payloads can contain hundreds of route coordinate pairs.
- **File**: `backend/src/server.js` (L23)
- **Function**: `express.json()` middleware
- **Code**: `app.use(express.json({ limit: '512kb' }));`
- **Simple explanation**: The JSON body limit is set to 512 KB so sharing full multi-route coordinate arrays doesn't hit Express's default 100 KB cap.

### Q76. Why does `server.js` also serve `/css` and `/js` from the project root?
- **Answer**: Lines 34–36 mount `rootPath/css` and `rootPath/js` for legacy root-level `index.html` compatibility alongside `frontend/dist` or `frontend/`.
- **File**: `backend/src/server.js` (L33–36)
- **Function**: Static middleware setup
- **Code**: `app.use('/css', express.static(path.join(rootPath, 'css')));`
- **Simple explanation**: It keeps static paths working for both the Vite frontend and any legacy root-level HTML assets.

### Q77. How does `backend/package.json` configure ES modules?
- **Answer**: It sets `"type": "module"` and uses Express `4.19.2`, `cors` `2.8.5`, `dotenv` `16.4.5`, and `morgan` `1.10.0`.
- **File**: `backend/package.json` (L1–17)
- **Function**: Package manifest
- **Code**: `"type": "module", "main": "src/server.js"`
- **Simple explanation**: Setting `"type": "module"` lets the Node.js backend use standard `import`/`export` syntax just like the frontend.

### Q78. How does `geocodeController.search` handle errors thrown by `geocodeService`?
- **Answer**: If `error.statusCode` is set (e.g., `400`, `429`, `502`, `504`), it responds directly with that status and JSON `{ status: 'error', message }`; otherwise it passes the error to `next(error)` for `errorHandler`.
- **File**: `backend/src/controllers/geocodeController.js` (L16–24)
- **Function**: `search(req, res, next)`
- **Code**: `if (error.statusCode) { return res.status(error.statusCode).json({ status: 'error', message: error.message }); } next(error);`
- **Simple explanation**: Known HTTP errors are returned directly with their status code, while unexpected crashes go to the global error handler.

### Q79. What does `geocodeService.searchAddress()` return for each Nominatim result?
- **Answer**: It normalizes each item to `{ lat, lon, display_name, type: item.type || item.category || '', importance: item.importance || 0, place_id: item.place_id }`.
- **File**: `backend/src/services/geocodeService.js` (L83–90)
- **Function**: `searchAddress(query)`
- **Code**: `const results = data.map(item => ({ lat: item.lat, lon: item.lon, display_name: item.display_name, ... }));`
- **Simple explanation**: It strips extra Nominatim fields and returns a clean 6-property object per place.

### Q80. How does `sharingController.getJourney()` respond if a `tripId` does not exist?
- **Answer**: It returns HTTP `404` with `{ status: 'error', message: `Journey with ID ${id} not found` }`.
- **File**: `backend/src/controllers/sharingController.js` (L29–34)
- **Function**: `getJourney(req, res, next)`
- **Code**: `if (!journey) return res.status(404).json({ status: 'error', message: ... });`
- **Simple explanation**: Requesting an unknown or expired trip ID returns a clean 404 JSON error.

### Q81. Why is `getSafetyDataForRoute` exported from `routingService.js` as well as `safetyService.js`?
- **Answer**: `routingService.js` imports `getSafetyDataForRoute` from `safetyService.js` and re-exports it at line 297, and `safetyController.js` imports it from `routingService.js`.
- **File**: `backend/src/services/routingService.js` (L3, L297), `backend/src/controllers/safetyController.js` (L1)
- **Function**: Re-export
- **Code**: `export { getSafetyDataForRoute };`
- **Simple explanation**: `routingService` re-exports `getSafetyDataForRoute` as a convenience facade for `safetyController`.

### Q82. How does `routingService.js` format the cache key for routes?
- **Answer**: It rounds source and destination lat/lng to 5 decimal places: ``route:${sLat.toFixed(5)},${sLng.toFixed(5)}:${dLat.toFixed(5)},${dLng.toFixed(5)}``.
- **File**: `backend/src/services/routingService.js` (L28)
- **Function**: `calculateRoutes()`
- **Code**: ``const cacheKey = `route:${sLat.toFixed(5)},${sLng.toFixed(5)}:${dLat.toFixed(5)},${dLng.toFixed(5)}`;``
- **Simple explanation**: Coordinates are rounded to 5 decimal places (~1 meter) so nearly identical clicks reuse the cached route.

### Q83. What happens if `OSRM` returns a JSON body with `routes: []`?
- **Answer**: Line 49 checks `if (!data || !data.routes || data.routes.length === 0) throw new Error("No paths returned from OSRM");`, which triggers the `catch` block and returns `getFallbackRoutes()`.
- **File**: `backend/src/services/routingService.js` (L49–51, L81–87)
- **Function**: `calculateRoutes()`
- **Code**: `if (!data || !data.routes || data.routes.length === 0) throw new Error("No paths returned from OSRM");`
- **Simple explanation**: If OSRM finds zero routes, the backend throws internally and falls back to synthetic routes.

### Q84. How does `server.js` handle `/api/*` requests that don't match any route?
- **Answer**: The catch-all `app.get('*', ...)` checks `if (req.path.startsWith('/api/')) return next();` so unknown API paths don't accidentally receive `index.html`.
- **File**: `backend/src/server.js` (L53–59)
- **Function**: Catch-all SPA fallback
- **Code**: `if (req.path.startsWith('/api/')) return next();`
- **Simple explanation**: Unknown `/api/` paths bypass the HTML SPA fallback so they don't return the webpage instead of a 404.

### Q85. What does `GET /health` at the root path do?
- **Answer**: `app.get('/health', (req, res) => res.redirect('/api/v1/health'))` redirects root health checks to the versioned `/api/v1/health` endpoint.
- **File**: `backend/src/server.js` (L42)
- **Function**: Root `/health` handler
- **Code**: `app.get('/health', (req, res) => res.redirect('/api/v1/health'));`
- **Simple explanation**: A root `/health` request simply redirects to `/api/v1/health`.

### Q86. Does the backend have any rate limiting middleware (e.g., `express-rate-limit`)?
- **Answer**: No. `backend/package.json` only has `express`, `cors`, `dotenv`, and `morgan`. There is no per-IP rate limiter on `/api/v1/*` or server-side throttle for Nominatim.
- **File**: `backend/package.json` (L11–16), `backend/src/server.js`
- **Function**: Middleware setup
- **Code**: `"dependencies": { "cors": "^2.8.5", "dotenv": "^16.4.5", "express": "^4.19.2", "morgan": "^1.10.0" }`
- **Simple explanation**: Currently there is no server-side rate-limiting package installed; only the frontend debounces search input.

### Q87. How does `geocodeService.js` handle `AbortError` vs `TimeoutError`?
- **Answer**: Line 98 checks `if (error.name === 'AbortError' || error.name === 'TimeoutError')` because `AbortController.abort()` throws `AbortError` in Node `fetch`, returning HTTP `504` on search.
- **File**: `backend/src/services/geocodeService.js` (L97–102)
- **Function**: `searchAddress()`
- **Code**: `if (error.name === 'AbortError' || error.name === 'TimeoutError') { err.statusCode = 504; throw err; }`
- **Simple explanation**: It checks both error names so a 10-second `AbortController` timeout cleanly returns a 504 Gateway Timeout.

### Q88. What does `POST /api/v1/journeys/share` return to the client?
- **Answer**: It returns `{ status: 'success', data: { id: tripId, url: `/spectator?tripId=${tripId}&routeId=${routeId}` } }`.
- **File**: `backend/src/controllers/sharingController.js` (L13–19)
- **Function**: `share(req, res, next)`
- **Code**: ``url: `/spectator?tripId=${tripId}&routeId=${routeId}` ``
- **Simple explanation**: It returns the generated `TRK-` ID and a relative `/spectator` URL containing both `tripId` and `routeId`.

### Q89. Is `verify.ps1` present in the backend folder?
- **Answer**: No. Although referenced in earlier project instructions, `C:\Users\rites\Desktop\SF\backend\verify.ps1` does not exist on disk.
- **File**: `backend/` (missing file)
- **Function**: N/A
- **Code**: N/A
- **Simple explanation**: That verification script is not present in the repository.

### Q90. How does `routingController.js` pass coordinates to `routingService.calculateRoutes()`?
- **Answer**: After validating `sLat`, `sLng`, `dLat`, `dLng` with `parseFloat`, it passes the original `source` and `destination` arrays to `routingService.calculateRoutes(source, destination)`.
- **File**: `backend/src/controllers/routingController.js` (L21–33)
- **Function**: `getRoutes(req, res, next)`
- **Code**: `const routes = await routingService.calculateRoutes(source, destination);`
- **Simple explanation**: The controller validates the numbers and forwards `source` and `destination` arrays to the routing service.

### Q91. How does `reverseGeocode` in `geocodeController.js` validate `lat` and `lon`?
- **Answer**: It checks `if (!lat || !lon)` (note: `lat=0` as a query string `'0'` is truthy, though `validateQueryParams` already ran), parses floats, checks `isNaN`, and delegates `[-90, 90]` / `[-180, 180]` bounds checking to `geocodeService.reverseGeocode()`.
- **File**: `backend/src/controllers/geocodeController.js` (L27–49), `backend/src/services/geocodeService.js` (L123–131)
- **Function**: `reverse()`, `reverseGeocode()`
- **Code**: `if (isNaN(latNum) || isNaN(lonNum))`
- **Simple explanation**: The controller ensures `lat` and `lon` are numbers, and the service checks they are within valid Earth bounds.

### Q92. What `zoom` level does the backend pass to Nominatim `/reverse`?
- **Answer**: `zoom: '16'` is passed in `URLSearchParams`, which requests street-level address granularity from Nominatim.
- **File**: `backend/src/services/geocodeService.js` (L140–146)
- **Function**: `reverseGeocode(lat, lon)`
- **Code**: `const params = new URLSearchParams({ lat: latitude.toString(), lon: longitude.toString(), format: 'jsonv2', addressdetails: '1', zoom: '16' });`
- **Simple explanation**: Passing `zoom=16` tells Nominatim to return street-level names rather than just city or country names.

### Q93. How does `morgan` log HTTP requests in `server.js`?
- **Answer**: `app.use(morgan('dev'))` logs colorized method, URL, status code, response time, and content length to stdout.
- **File**: `backend/src/server.js` (L25)
- **Function**: `morgan('dev')`
- **Code**: `app.use(morgan('dev'));`
- **Simple explanation**: Morgan's `dev` preset prints a concise one-line summary of every incoming API request in the terminal.

### Q94. What happens if `frontend/dist` does not exist when `server.js` starts?
- **Answer**: `fs.existsSync(distPath)` evaluates to `false`, so `staticPath` falls back to `../../frontend` (`devPath`), serving the unbundled ES modules directly.
- **File**: `backend/src/server.js` (L28–31)
- **Function**: Static path resolution
- **Code**: `const staticPath = fs.existsSync(distPath) ? distPath : devPath;`
- **Simple explanation**: If no production build exists in `dist`, Express automatically serves the raw `frontend/` folder instead.

### Q95. What does `routingService.js` do with `data.routes` from OSRM?
- **Answer**: It maps each OSRM route's `[lng, lat]` GeoJSON coordinates to `[lat, lng]`, evaluates its safety via `evaluateRouteSafety()`, and returns `{ id, name, distance, duration, coordinates, safetyScore, breakdown }`.
- **File**: `backend/src/services/routingService.js` (L57–70)
- **Function**: `calculateRoutes()`
- **Code**: `const coordinates = route.geometry.coordinates.map(c => [c[1], c[0]]);`
- **Simple explanation**: It flips OSRM's `[lng, lat]` coordinates to Leaflet's `[lat, lng]` format and attaches the computed safety score.

### Q96. Why does `getRoutes` in `RoutingService.js` (frontend) use relative URL `/api/v1/routes`?
- **Answer**: Using a relative `/api/v1/...` path works both when served by Express on port 5000 and when proxied by Vite in development (or same-origin deployment), avoiding hardcoded `localhost:5000` URLs.
- **File**: `frontend/src/services/RoutingService.js` (L3, L16)
- **Function**: `RoutingService.getRoutes()`, `getSafetyZones()`
- **Code**: `const res = await fetch('/api/v1/routes', { method: 'POST', ... });`
- **Simple explanation**: Relative `/api/v1` paths keep the frontend portable across localhost, Vite, and deployed hosts without changing URLs.

### Q97. Does `sharingController.share` validate the structure of `routes`?
- **Answer**: No. It only checks `if (!routeId || !routes)`, so any non-falsy `routes` value (even an empty array or non-array) is stored in `activeTrips`.
- **File**: `backend/src/controllers/sharingController.js` (L5–11)
- **Function**: `share(req, res, next)`
- **Code**: `if (!routeId || !routes) return res.status(400)...`
- **Simple explanation**: It checks that `routeId` and `routes` are present, but doesn't validate the inner structure of the routes array.

### Q98. What happens if `Nominatim` returns a non-array JSON response on `/search`?
- **Answer**: Line 77 checks `if (!Array.isArray(data))`, logs a warning, and returns `[]` so the frontend displays "No results found" instead of crashing on `.map()`.
- **File**: `backend/src/services/geocodeService.js` (L77–80)
- **Function**: `searchAddress(query)`
- **Code**: `if (!Array.isArray(data)) { logger.warn(...); return []; }`
- **Simple explanation**: A type guard returns an empty array if Nominatim sends an unexpected object instead of an array.

### Q99. How does `backend/src/utils/logger.js` work, and where is it used?
- **Answer**: All backend services (`routingService`, `geocodeService`, `sharingService`, `cacheService`), `server.js`, and `errorHandler.js` import `logger` from `../utils/logger.js` for structured `info`, `warn`, and `error` logging.
- **File**: `backend/src/server.js` (L8), `backend/src/services/routingService.js` (L2)
- **Function**: `logger.info()`, `logger.warn()`, `logger.error()`
- **Code**: `logger.info(\`Route cache hit for coords: [\${sLat}, \${sLng}] -> [\${dLat}, \${dLng}]\`);`
- **Simple explanation**: Services use a shared `logger` utility for consistent info, warning, and error logs across the backend.

### Q100. Why does `config.js` define `clientUrl` if `server.js` uses `process.env.CORS_ORIGIN`?
- **Answer**: `config.clientUrl` (`http://localhost:5173`) is defined in `config.js` L7 as a config property, but `server.js` L19 reads `process.env.CORS_ORIGIN || '*'` directly, leaving `config.clientUrl` unused in `server.js`.
- **File**: `backend/src/config/config.js` (L7), `backend/src/server.js` (L19)
- **Function**: Config export / CORS setup
- **Code**: `origin: process.env.CORS_ORIGIN || '*'`
- **Simple explanation**: `clientUrl` is available in `config.js` for locking down CORS, though `server.js` currently reads `CORS_ORIGIN` directly.

---

## Section 3: Mapping & Routing Questions (Q101–Q150)

### Q101. [PRIORITY] How are three routes generated?
- **Answer**: By default, `config.osrmBaseUrl` has a typo (`https://router.projectosrm.org`, missing hyphen), so OSRM fails and `getFallbackRoutes()` generates 3 synthetic routes (a 2-point straight line for Fastest, and two 4-point offset polylines for Safest and Alternative). When OSRM *does* succeed, it requests `alternatives=true`; if OSRM returns only 1 route, `createSimulatedAlternative()` fabricates a 2nd route with a sine-wave coordinate shift (yielding 2 routes, not 3).
- **File**: `backend/src/services/routingService.js` (L37, L72–75, L90–121, L180–296), `backend/src/config/config.js` (L8)
- **Function**: `calculateRoutes()`, `createSimulatedAlternative()`, `getFallbackRoutes()`
- **Code**: `if (processedRoutes.length === 1) { processedRoutes.push(createSimulatedAlternative(processedRoutes[0], safetyData)); }`
- **Simple explanation**: Due to an OSRM URL typo, the app currently falls back to 3 synthetic offset routes; even with OSRM fixed, if OSRM returns only 1 route, the backend simulates a 2nd route mathematically.

### Q102. [PRIORITY] Why does the route sometimes pass through buildings?
- **Answer**: Two reasons in `routingService.js`: (1) `getFallbackRoutes()` draws straight-line or 4-point polylines between `[source, dest]` ignoring roads and buildings; (2) `createSimulatedAlternative()` shifts intermediate OSRM road vertices by `±0.0022° * sin((i / len) * π)` (~240m), pushing the polyline off the street network across buildings and blocks.
- **File**: `backend/src/services/routingService.js` (L92–102, L190–244)
- **Function**: `createSimulatedAlternative()`, `getFallbackRoutes()`
- **Code**: `return [c[0] + offsetLat * factor, c[1] - offsetLng * factor];`
- **Simple explanation**: Routes cut across buildings when either the straight-line fallback runs or `createSimulatedAlternative` mathematically shifts road coordinates by ~240 meters.

### Q103. [PRIORITY] What OSRM routing profile is used?
- **Answer**: It uses the `foot` (pedestrian walking) profile: `/route/v1/foot/{sLng},{sLat};{dLng},{dLat}?geometries=geojson&overview=full&alternatives=true`.
- **File**: `backend/src/services/routingService.js` (L37)
- **Function**: `calculateRoutes()`
- **Code**: ``const url = `${config.osrmBaseUrl}/route/v1/foot/${sourceLngLat};${destLngLat}?geometries=geojson&overview=full&alternatives=true`;``
- **Simple explanation**: SafePath queries OSRM's `foot` walking profile with full GeoJSON geometry and alternatives enabled.

### Q104. Why does `routingService.js` swap `[lng, lat]` to `[lat, lng]`?
- **Answer**: OSRM returns GeoJSON coordinates in `[longitude, latitude]` order, whereas Leaflet's `L.polyline()` and `getDistance()` expect `[latitude, longitude]`.
- **File**: `backend/src/services/routingService.js` (L35–37, L54, L58)
- **Function**: `calculateRoutes()`
- **Code**: `const coordinates = route.geometry.coordinates.map(c => [c[1], c[0]]);`
- **Simple explanation**: OSRM uses `[lon, lat]` (GeoJSON standard) while Leaflet uses `[lat, lon]`, so the backend flips every coordinate pair.

### Q105. What default map center and zoom level does `MapManager.init()` use?
- **Answer**: It initializes `L.map('map', { zoomControl: false }).setView(DEFAULT_CENTER, 14)`, where `DEFAULT_CENTER` is `[16.5062, 80.6480]` (Vijayawada, India).
- **File**: `frontend/src/map/MapManager.js` (L9–11), `frontend/src/config/constants.js` (L1)
- **Function**: `MapManager.init(onClickCallback)`
- **Code**: `MapState.mapInstance = L.map('map', { zoomControl: false }).setView(DEFAULT_CENTER, 14);`
- **Simple explanation**: The map starts centered on Vijayawada at zoom level 14 with the zoom control moved to the bottom-right.

### Q106. What Leaflet LayerGroups are created at map initialization?
- **Answer**: Five `L.layerGroup()` instances are added to `MapState.mapInstance`: `policeLayer`, `lightingLayer`, `crowdLayer`, `highRiskLayer`, and `routeLayer`.
- **File**: `frontend/src/map/MapManager.js` (L24–29)
- **Function**: `MapManager.init()`
- **Code**: `MapState.policeLayer = L.layerGroup().addTo(MapState.mapInstance);`
- **Simple explanation**: Five separate Leaflet layer groups organize police, lighting, crowd, high-risk zones, and route polylines.

### Q107. What tile servers are used for map rendering?
- **Answer**: Default is OpenStreetMap (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`, `maxZoom: 19`), and toggling Google style switches to `https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}`.
- **File**: `frontend/src/map/MapManager.js` (L14–17, L51–56)
- **Function**: `MapManager.init()`, `MapManager.setTileStyle()`
- **Code**: `L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 })`
- **Simple explanation**: The map uses standard OpenStreetMap tiles by default and can switch to Google Maps street tiles in Settings.

### Q108. How does `orderRoutes()` rank and color the returned routes?
- **Answer**: It picks the route with maximum `safetyScore` as `"Safest Route"` (`var(--color-safe)`), then from the remaining routes picks minimum `duration` as `"Fastest Route"` (`var(--color-primary)`), and labels any others `"Alternative Route"` (`var(--text-muted)`).
- **File**: `backend/src/services/routingService.js` (L123–170)
- **Function**: `orderRoutes(routes)`
- **Code**: `safestRoute.name = "Safest Route"; fastestRoute.name = "Fastest Route";`
- **Simple explanation**: Routes are ranked by highest safety score first (Safest), then shortest duration (Fastest), with any third route labeled Alternative.

### Q109. How does `createSimulatedAlternative()` calculate distance, duration, and safety?
- **Answer**: It multiplies `primaryRoute.distance` and `duration` by `1.15`, shifts intermediate points with `Math.sin((i / coords.length) * Math.PI) * 0.0022`, evaluates `evaluateRouteSafety(altCoords, safetyData)`, and subtracts fixed penalties (`score - 10`, `lighting - 15`, `police - 10`, `crowd - 20`, `transit - 5`, `traffic + 10`).
- **File**: `backend/src/services/routingService.js` (L90–121)
- **Function**: `createSimulatedAlternative(primaryRoute, safetyData)`
- **Code**: `safetyScore: Math.max(15, safetyEvaluation.score - 10)`
- **Simple explanation**: The simulated alternative is 15% longer in distance/time, curved outward by a sine wave, and penalized across all safety factors.

### Q110. How does `getFallbackRoutes()` estimate walking duration?
- **Answer**: It computes `getRouteLength(coords)` in meters using Haversine `getDistance()` and divides by `1.3` m/s (~4.68 km/h average walking speed), clamped to at least `60s` (Fastest), `90s` (Safest), or `120s` (Alternative).
- **File**: `backend/src/services/routingService.js` (L172–178, L192, L219, L246)
- **Function**: `getRouteLength()`, `getFallbackRoutes()`
- **Code**: `const fastestDur = Math.max(60, Math.round(fastestDist / 1.3));`
- **Simple explanation**: Fallback walking duration divides the Haversine polyline length by 1.3 meters per second.

### Q111. How does `RouteController.findRoutes()` fit the map viewport to the calculated routes?
- **Answer**: It creates `L.latLngBounds([source, destination])` and calls `MapState.mapInstance.fitBounds(bounds, { padding: [50, 50] })`.
- **File**: `frontend/src/routing/RouteController.js` (L30–31)
- **Function**: `RouteController.findRoutes()`
- **Code**: `const bounds = L.latLngBounds([source, destination]); MapState.mapInstance.fitBounds(bounds, { padding: [50, 50] });`
- **Simple explanation**: After drawing the routes, Leaflet zooms and pans so both the start and destination pins fit with 50px padding.

### Q112. How are crowd density zones drawn on the map?
- **Answer**: `LayerManager.populateSafetyLayers()` draws each `crowd` item as an `L.circle` with `radius: zone.radius`, `fillOpacity: 0.12`, dashed border (`dashArray: '3, 5'`), colored `#eab308` (High), `#f59e0b` (Medium), or `#a855f7` (Low), added to `crowdLayer`.
- **File**: `frontend/src/map/LayerManager.js` (L73–89)
- **Function**: `LayerManager.populateSafetyLayers()`
- **Code**: `L.circle(zone.coords, { radius: zone.radius, fillOpacity: 0.12, dashArray: '3, 5' }).addTo(MapState.crowdLayer);`
- **Simple explanation**: Crowd zones appear as semi-transparent dashed circles colored yellow, amber, or purple by density level.

### Q113. How are high-risk danger zones drawn on the map?
- **Answer**: Each `risk` item is drawn as a red `L.circle` (`#ef4444`, `fillOpacity: 0.25`, `weight: 2`, `dashArray: '5, 5'`) added to `MapState.highRiskLayer`.
- **File**: `frontend/src/map/LayerManager.js` (L91–103)
- **Function**: `LayerManager.populateSafetyLayers()`
- **Code**: `L.circle(zone.coords, { radius: zone.radius, color: '#ef4444', fillOpacity: 0.25, dashArray: '5, 5' }).addTo(MapState.highRiskLayer);`
- **Simple explanation**: Danger zones render as dashed red circles with 25% fill opacity on `highRiskLayer`.

### Q114. Why can't the user toggle off red high-risk danger zones in Settings?
- **Answer**: Settings only has toggles for `heatmap` (`crowdLayer`), `lighting` (`lightingLayer`), and `police` (`policeLayer`); `LayerManager.toggleLayer()` has no case for `highRiskLayer`.
- **File**: `frontend/src/map/LayerManager.js` (L4–18), `frontend/index.html` (L320–343)
- **Function**: `LayerManager.toggleLayer()`
- **Code**: `if (layerName === 'heatmap') ... else if (layerName === 'lighting') ... else if (layerName === 'police') ...`
- **Simple explanation**: The high-risk red circles are always visible once populated because Settings has no toggle wired to `highRiskLayer`.

### Q115. How are police, lighting, and transit markers styled in Leaflet?
- **Answer**: They use `L.divIcon` (`className: 'safety-marker'`, `iconSize: [32, 32]`, `iconAnchor: [16, 16]`) wrapping FontAwesome icons (`fa-building-shield`, `fa-lightbulb`, `fa-bus`) inside styled `.marker-inner` divs.
- **File**: `frontend/src/map/LayerManager.js` (L32–71)
- **Function**: `LayerManager.populateSafetyLayers()`
- **Code**: `const icon = L.divIcon({ className: 'safety-marker', iconSize: [32, 32], iconAnchor: [16, 16] });`
- **Simple explanation**: Safety markers use custom 32×32 HTML `L.divIcon` badges with FontAwesome icons rather than default Leaflet PNG pins.

### Q116. What does `overview=full&geometries=geojson` do in the OSRM request?
- **Answer**: `geometries=geojson` returns uncompressed `[lng, lat]` coordinate arrays instead of encoded polylines, and `overview=full` returns the complete high-resolution geometry rather than a simplified overview.
- **File**: `backend/src/services/routingService.js` (L37)
- **Function**: `calculateRoutes()`
- **Code**: `?geometries=geojson&overview=full&alternatives=true`
- **Simple explanation**: It asks OSRM for full-detail GeoJSON coordinate arrays so we don't need a polyline decoder on the backend.

### Q117. How does `RouteCardComponent` estimate car travel time from walking duration?
- **Answer**: It divides the pedestrian `route.duration` by `5.5` (`Math.round(route.duration / 5.5)`), assuming a vehicle travels 5.5× faster than walking.
- **File**: `frontend/src/components/RouteCardComponent.js` (L13)
- **Function**: `RouteCardComponent.render()`
- **Code**: `const vehicleFormatted = formatDuration(Math.round(route.duration / 5.5)); // 5.5x faster in vehicle`
- **Simple explanation**: Rather than making a second OSRM `driving` call, the card estimates car time by dividing walking duration by 5.5.

### Q118. What happens in `RouteRenderer.drawRoutes()` when the user clicks a different route card?
- **Answer**: `selectRoute(routeId)` calls `RouteRenderer.drawRoutes(RouteState.routes, routeId, onRouteSelected)`, which clears `routeLayer` and redraws all polylines so the newly selected route gets `weight: 6`, `opacity: 0.9`, `route.color`, and `bringToFront()`.
- **File**: `frontend/src/routing/RouteRenderer.js` (L4–32), `frontend/src/routing/RouteController.js` (L36–40)
- **Function**: `RouteRenderer.drawRoutes()`, `RouteController.selectRoute()`
- **Code**: `if (isSelected) { polyline.bringToFront(); }`
- **Simple explanation**: Selecting a route clears and redraws the route layer so the chosen path stands out in color on top of the others.

### Q119. How does `JourneyController.interpolateCoordinates()` smooth the simulated walk?
- **Answer**: For each segment between consecutive route vertices, it computes `stepsPerSegment = Math.max(2, Math.round(numSteps / segments))` (with `numSteps = 25`) and linearly interpolates `[lat, lng]` points along each segment.
- **File**: `frontend/src/tracking/JourneyController.js` (L28–49)
- **Function**: `interpolateCoordinates(coords, numSteps = 25)`
- **Code**: `interpolated.push([start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t]);`
- **Simple explanation**: It inserts intermediate points along every route segment so the simulated user marker moves smoothly across ~25 steps.

### Q120. How does `JourneyController` compute remaining distance at each step?
- **Answer**: It sums `getDistance(coordinates[idx], coordinates[idx + 1])` from `currentCoordsIndex` to the end of the interpolated array and formats `>= 1000` as `km` or `< 1000` as `m`.
- **File**: `frontend/src/tracking/JourneyController.js` (L117–121)
- **Function**: `JourneyController.start()`
- **Code**: `for (let idx = JourneyState.currentCoordsIndex; idx < coordinates.length - 1; idx++) remDist += getDistance(...);`
- **Simple explanation**: On every tick, it sums the Haversine distances of all remaining segments and formats them in meters or kilometers.

### Q121. What happens when `JourneyController.start()` reaches the final coordinate?
- **Answer**: When `JourneyState.currentCoordsIndex >= coordinates.length`, it calls `this.stop()` (clearing the interval, removing `simulatedUserMarker`, and clearing `localStorage`) and invokes `onFinished()`.
- **File**: `frontend/src/tracking/JourneyController.js` (L88–92, L135–149)
- **Function**: `JourneyController.start()`, `JourneyController.stop()`
- **Code**: `if (JourneyState.currentCoordsIndex >= coordinates.length) { this.stop(); if (onFinished) onFinished(); return; }`
- **Simple explanation**: Reaching the destination stops the timer, removes the walking marker, clears `localStorage`, and shows a completion toast.

### Q122. Why does `RouteController.findRoutes()` only request safety zones for `routes[0].coordinates`?
- **Answer**: Line 16 passes `routes[0].coordinates` (the Safest Route) to `RoutingService.getSafetyZones()`. Because `getSafetyDataForRoute()` returns city-level fixtures anchored on `routeCoords[0]`, all routes in that city share the same fixture set.
- **File**: `frontend/src/routing/RouteController.js` (L16)
- **Function**: `RouteController.findRoutes()`
- **Code**: `const safetyData = await RoutingService.getSafetyZones(routes[0].coordinates);`
- **Simple explanation**: It fetches safety markers once using the safest route's coordinates since all alternatives in the same city share those fixtures.

### Q123. How does `getSafetyDataForRoute(routeCoords)` behave if `routeCoords` has fewer than 2 points?
- **Answer**: It returns `AP_CITIES_DATA.vijayawada` as the default fallback dataset.
- **File**: `backend/src/services/safetyService.js` (L217–220)
- **Function**: `getSafetyDataForRoute(routeCoords)`
- **Code**: `if (!routeCoords || routeCoords.length < 2) { return AP_CITIES_DATA.vijayawada; }`
- **Simple explanation**: If fewer than two coordinates are provided, it defaults to the Vijayawada safety dataset.

### Q124. How does `MarkerManager` support dragging start/destination pins?
- **Answer**: `MarkerManager` creates draggable Leaflet markers for source and destination and invokes the callback registered via `MarkerManager.registerMarkerMovedCallback(handleMarkerDragged)` on `dragend`.
- **File**: `frontend/src/main.js` (L50, L496–505)
- **Function**: `MarkerManager.registerMarkerMovedCallback()`, `handleMarkerDragged()`
- **Code**: `MarkerManager.registerMarkerMovedCallback(handleMarkerDragged);`
- **Simple explanation**: Users can drag either pin on the map, which updates the route coordinates and triggers reverse geocoding.

### Q125. What is the difference between `MapState.currentLocation` and `MapState.sourceCoords`?
- **Answer**: `MapState.currentLocation` is initialized to `[16.5062, 80.6480]` (default Vijayawada), whereas `MapState.sourceCoords` starts `null` and is set when the user searches, clicks the map, or clicks "Use current location".
- **File**: `frontend/src/state/State.js` (L10–15)
- **Function**: `MapState` object
- **Code**: `sourceCoords: null, currentLocation: [16.5062, 80.6480]`
- **Simple explanation**: `currentLocation` holds the default Vijayawada fallback center, while `sourceCoords` holds the user's chosen starting point.

### Q126. Why does `getClosestAPCity()` only check `routeCoords[0]`?
- **Answer**: `getSafetyDataForRoute()` passes `start[0], start[1]` (`routeCoords[0]`) to `getClosestAPCity()`, so a long route starting outside an AP city but ending inside one will still use synthetic fixtures instead of `AP_CITIES_DATA`.
- **File**: `backend/src/services/safetyService.js` (L222–227)
- **Function**: `getSafetyDataForRoute()`
- **Code**: `const start = routeCoords[0]; const apCityKey = getClosestAPCity(start[0], start[1]);`
- **Simple explanation**: City matching only inspects the route's starting coordinate, not the midpoint or destination.

### Q127. What happens when `MapManager.recenter()` is called?
- **Answer**: It calls `MapState.mapInstance.setView(coords, zoom)` with defaults `DEFAULT_CENTER` and zoom `14`.
- **File**: `frontend/src/map/MapManager.js` (L41–45)
- **Function**: `MapManager.recenter(coords, zoom)`
- **Code**: `MapState.mapInstance.setView(coords, zoom);`
- **Simple explanation**: It centers the Leaflet map on the given coordinates at the specified zoom level.

### Q128. How does `btn-pick-dest` change map click behavior?
- **Answer**: Clicking `#btn-pick-dest` sets `MapState.mapPickTarget = 'dest'` and adds `.active` to the button, forcing the very next map click in `handleMapClick()` to set `destCoords` even if `sourceCoords` is already set.
- **File**: `frontend/src/main.js` (L238–244, L476–482)
- **Function**: `handleMapClick(latlng)`
- **Code**: `if (MapState.mapPickTarget === 'dest') { MapState.destCoords = [latlng.lat, latlng.lng]; ... }`
- **Simple explanation**: Activating the destination pin button overrides normal click order so the next map click updates the destination.

### Q129. What Leaflet `lineJoin` and `color` options are used for route polylines?
- **Answer**: `L.polyline()` uses `lineJoin: 'round'`, `weight: 6 | 4`, `opacity: 0.9 | 0.45`, and `color: isSelected ? route.color : "#64748b"`.
- **File**: `frontend/src/routing/RouteRenderer.js` (L11–20)
- **Function**: `RouteRenderer.drawRoutes()`
- **Code**: `L.polyline(route.coordinates, { color: color, weight: weight, opacity: opacity, lineJoin: 'round' })`
- **Simple explanation**: Polylines use rounded corners and CSS theme colors when selected, or slate gray `#64748b` when unselected.

### Q130. Why does `routingService.js` pass `primaryCoords` (from `data.routes[0]`) to `getSafetyDataForRoute()`?
- **Answer**: Line 54–55 extracts `data.routes[0].geometry.coordinates` to establish a single `safetyData` fixture set so all OSRM route alternatives are scored consistently against the same hazards and assets.
- **File**: `backend/src/services/routingService.js` (L53–55)
- **Function**: `calculateRoutes()`
- **Code**: `const primaryCoords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]); const safetyData = getSafetyDataForRoute(primaryCoords);`
- **Simple explanation**: Fetching safety fixtures once for the primary route ensures all alternatives are scored against the exact same baseline data.

### Q131. How does `getDegreeDistanceSq()` work in `safetyService.js`?
- **Answer**: It computes squared Euclidean distance in degrees: `(c1[0] - c2[0])^2 + (c1[1] - c2[1])^2`, avoiding `Math.sqrt` and trig overhead when checking if a point is within `0.08 deg²` (~30 km) of a city center.
- **File**: `backend/src/services/safetyService.js` (L19–21, L209)
- **Function**: `getDegreeDistanceSq(c1, c2)`, `getClosestAPCity()`
- **Code**: `return Math.pow(c1[0] - c2[0], 2) + Math.pow(c1[1] - c2[1], 2);`
- **Simple explanation**: It uses fast squared-degree distance to quickly find which of the 7 AP cities is closest to the route start.

### Q132. How does `getDistance()` compute real-world meters between two `[lat, lng]` coordinates?
- **Answer**: It implements the Haversine formula with Earth radius `R = 6371000` meters, converting degrees to radians (`* Math.PI / 180`).
- **File**: `backend/src/services/safetyService.js` (L4–16), `frontend/src/tracking/JourneyController.js` (L4–16)
- **Function**: `getDistance(c1, c2)`
- **Code**: `const R = 6371000; ... return R * c;`
- **Simple explanation**: Both backend and frontend use the standard Haversine spherical Earth formula to measure distances in meters.

### Q133. Why is `getDistance()` duplicated in `safetyService.js` and `JourneyController.js`?
- **Answer**: `safetyService.js` runs in Node.js (backend) while `JourneyController.js` runs in the browser (frontend) without a shared `common/` package, so each module defines its own copy.
- **File**: `backend/src/services/safetyService.js` (L4–16), `frontend/src/tracking/JourneyController.js` (L4–16)
- **Function**: `getDistance(c1, c2)`
- **Code**: Identical Haversine implementation in both files
- **Simple explanation**: Because frontend and backend don't share a common utility module, each side has its own copy of the Haversine function.

### Q134. What happens if `MapState.mapInstance` is already initialized when `MapManager.init()` is called?
- **Answer**: Line 6 checks `if (MapState.mapInstance) return MapState.mapInstance;`, preventing duplicate Leaflet map initialization errors.
- **File**: `frontend/src/map/MapManager.js` (L6)
- **Function**: `MapManager.init()`
- **Code**: `if (MapState.mapInstance) return MapState.mapInstance;`
- **Simple explanation**: A singleton guard returns the existing map instance if `init()` is ever called twice.

### Q135. How does `JourneyController` pan the map during simulated navigation?
- **Answer**: Every 3rd step (`if (JourneyState.currentCoordsIndex % 3 === 0)`), it calls `MapManager.recenter(nextCoords, 16)`.
- **File**: `frontend/src/tracking/JourneyController.js` (L100–102)
- **Function**: `JourneyController.start()`
- **Code**: `if (JourneyState.currentCoordsIndex % 3 === 0) { MapManager.recenter(nextCoords, 16); }`
- **Simple explanation**: The map re-centers on the walking marker at zoom 16 every three steps so the view follows the user smoothly.

### Q136. What happens in `getFallbackRoutes()` for `safestCoords` and `alternateCoords`?
- **Answer**: `safestCoords` adds 2 midpoints offset by `(+0.0010, -0.0008)` and `(+0.0008, -0.0010)`, while `alternateCoords` adds 2 midpoints offset in the opposite direction `(-0.0012, +0.0012)`.
- **File**: `backend/src/services/routingService.js` (L209–244)
- **Function**: `getFallbackRoutes(source, dest)`
- **Code**: `const safestMid1 = [source[0] + latDiff * 0.35 + 0.0010, source[1] + lngDiff * 0.25 - 0.0008];`
- **Simple explanation**: Fallback routes create three distinct shapes by bowing Safest and Alternative in opposite directions around the straight-line Fastest route.

### Q137. Why are fallback routes in `getFallbackRoutes()` not passed through `evaluateRouteSafety()`?
- **Answer**: `getFallbackRoutes()` skips `evaluateRouteSafety()` and instead generates `safestBreakdown`, `fastestBreakdown`, and `altBreakdown` directly from bit-shifted slices of `coordHash` (`coordHash >> 1`, `>> 5`, `>> 10`, etc.).
- **File**: `backend/src/services/routingService.js` (L193–260)
- **Function**: `getFallbackRoutes(source, dest)`
- **Code**: `lighting: Math.min(100, Math.max(40, 65 + (coordHash % 35)))`
- **Simple explanation**: Offline fallback routes compute synthetic breakdown scores directly from coordinate bit-shifts rather than scanning safety fixtures.

### Q138. What happens if `orderRoutes()` receives only 1 route?
- **Answer**: `safestRoute` is set to `routes[0]` (`"Safest Route"`), `remaining` is empty, `fastestRoute` stays `null`, and `orderRoutes()` returns `[safestRoute]`.
- **File**: `backend/src/services/routingService.js` (L123–169)
- **Function**: `orderRoutes(routes)`
- **Code**: `const ordered = [safestRoute]; if (fastestRoute) ordered.push(fastestRoute);`
- **Simple explanation**: If only one route exists, `orderRoutes` returns a single-element array labeled `"Safest Route"`.

### Q139. Why does `orderRoutes()` use CSS variable strings like `"var(--color-safe)"` for `route.color`?
- **Answer**: `RouteRenderer.drawRoutes()` passes `route.color` to Leaflet's `L.polyline({ color })`, which renders as an SVG `stroke` attribute where modern browsers resolve CSS custom properties like `var(--color-safe)`.
- **File**: `backend/src/services/routingService.js` (L135, L151, L157), `frontend/src/routing/RouteRenderer.js` (L13–16)
- **Function**: `orderRoutes()`, `RouteRenderer.drawRoutes()`
- **Code**: `safestRoute.color = "var(--color-safe)";`
- **Simple explanation**: Using CSS variables lets Leaflet SVG polylines automatically match the frontend stylesheet's theme colors.

### Q140. How does `RouteRenderer.clearRoutes()` remove polylines from the map?
- **Answer**: It calls `MapState.routeLayer.clearLayers()`, removing all route polylines without affecting markers or safety layers.
- **File**: `frontend/src/routing/RouteRenderer.js` (L34–38)
- **Function**: `RouteRenderer.clearRoutes()`
- **Code**: `if (MapState.routeLayer) { MapState.routeLayer.clearLayers(); }`
- **Simple explanation**: Clearing routes empties only `routeLayer`, leaving police, lighting, and crowd layers intact.

### Q141. What happens to `activeTrips` routes if a user shares a journey before calculating a route?
- **Answer**: `shareLiveJourneyLink()` checks `if (!RouteState.selectedRouteId || RouteState.routes.length === 0)` and shows `'No active route to share.'` without calling the backend.
- **File**: `frontend/src/main.js` (L799–802)
- **Function**: `shareLiveJourneyLink()`
- **Code**: `if (!RouteState.selectedRouteId || RouteState.routes.length === 0) { ToastComponent.show('No active route to share.'); return; }`
- **Simple explanation**: A guard blocks sharing and shows a toast if no route has been calculated yet.

### Q142. How does `btn-recenter-map` choose where to center the map?
- **Answer**: It uses `MapState.sourceCoords || MapState.currentLocation` and calls `MapManager.recenter(center, 15)`.
- **File**: `frontend/src/main.js` (L257–264)
- **Function**: `setupEventHandlers()`
- **Code**: `const center = MapState.sourceCoords || MapState.currentLocation; MapManager.recenter(center, 15);`
- **Simple explanation**: Clicking the recenter button snaps to the user's selected start point, or falls back to Vijayawada if none is set.

### Q143. What happens if `RouteState.routes` has 2 routes and the user clicks "Start Safest Journey"?
- **Answer**: `initiateJourneyTracking()` finds `RouteState.routes.find(r => r.id === RouteState.selectedRouteId)`—so it actually tracks whichever route is currently selected, not strictly `routes[0]`.
- **File**: `frontend/src/main.js` (L719–720)
- **Function**: `initiateJourneyTracking()`
- **Code**: `const selectedRoute = RouteState.routes.find(r => r.id === RouteState.selectedRouteId);`
- **Simple explanation**: Despite the button text "Start Safest Journey", it starts tracking whichever route card the user currently has selected.

### Q144. How does `JourneyController` format the simulated user marker on the map?
- **Answer**: It creates an `L.divIcon` (`24x24`) with class `marker-inner pulse-indicator`, blue background `#3b82f6`, and `<i class="fa-solid fa-person-walking">`, binding popup `"My Live Location / Status: Navigating Safely"`.
- **File**: `frontend/src/tracking/JourneyController.js` (L60–72)
- **Function**: `JourneyController.start()`
- **Code**: `JourneyState.simulatedUserMarker = L.marker(startCoords, { icon }).addTo(MapState.mapInstance);`
- **Simple explanation**: The simulated walker appears as a pulsing blue 24×24 walking-person badge on the map.

### Q145. What happens to `simulatedUserMarker` when `JourneyController.stop()` is called?
- **Answer**: It removes `JourneyState.simulatedUserMarker` from `MapState.mapInstance` via `removeLayer()` and sets it to `null`.
- **File**: `frontend/src/tracking/JourneyController.js` (L141–144)
- **Function**: `JourneyController.stop()`
- **Code**: `MapState.mapInstance.removeLayer(JourneyState.simulatedUserMarker); JourneyState.simulatedUserMarker = null;`
- **Simple explanation**: Stopping tracking cleanly removes the pulsing blue walker marker from the map.

### Q146. Why does `RoutingService` use `POST /api/v1/routes` instead of `GET`?
- **Answer**: Using `POST` allows sending structured `[lat, lng]` coordinate arrays (`{ source, destination }`) cleanly in the JSON body without URL-encoding array syntax.
- **File**: `frontend/src/services/RoutingService.js` (L2–9), `backend/src/routes/api.js` (L28)
- **Function**: `RoutingService.getRoutes()`
- **Code**: `body: JSON.stringify({ source, destination })`
- **Simple explanation**: `POST` lets the frontend send structured JSON coordinate arrays cleanly in the request body.

### Q147. Why does `POST /api/v1/safety/zones` exist separately from `POST /api/v1/routes`?
- **Answer**: `/routes` returns scored route polylines, while `/safety/zones` returns the underlying `police`, `lighting`, `transit`, `crowd`, and `risk` map fixtures so `LayerManager` can render them (and Spectator Mode can fetch them for a shared route).
- **File**: `backend/src/routes/api.js` (L28, L31), `frontend/src/main.js` (L640)
- **Function**: `getSafetyZones()`, `checkUrlParameters()`
- **Code**: `RoutingService.getSafetyZones(targetRoute.coordinates)`
- **Simple explanation**: Separating `/safety/zones` lets both normal routing and Spectator Mode fetch map markers independently of route calculation.

### Q148. What happens if `OSRM` returns a route where `distance` is 0 or very short?
- **Answer**: `evaluateRouteSafety()` still samples at least 1 point (`sampleRate = Math.max(1, Math.floor(len / 15))`), and `RouteCardComponent` renders `(0 / 1000).toFixed(1)` as `"0.0 km"`.
- **File**: `backend/src/services/safetyService.js` (L332), `frontend/src/components/RouteCardComponent.js` (L11)
- **Function**: `evaluateRouteSafety()`, `RouteCardComponent.render()`
- **Code**: `const sampleRate = Math.max(1, Math.floor(coordinates.length / 15));`
- **Simple explanation**: `Math.max(1, ...)` guarantees at least one sample point is evaluated even on very short routes.

### Q149. How does `geocodeService.searchAddress()` handle Indian regional languages?
- **Answer**: It sets `'Accept-Language': 'en,hi,ta,kn,te'` in HTTP headers and `'accept-language': 'en'` in query params so Nominatim returns English display names suitable for the sidebar dropdown.
- **File**: `backend/src/services/geocodeService.js` (L12, L41)
- **Function**: `searchAddress(query)`
- **Code**: `'accept-language': 'en'`
- **Simple explanation**: It requests English place names from Nominatim via `accept-language=en` while listing Indian languages in the HTTP header.

### Q150. Why does `MapManager.init()` disable the default Leaflet zoom control and re-add it?
- **Answer**: It passes `{ zoomControl: false }` to `L.map()` so the default top-left `+`/`-` buttons don't overlap the sidebar, and re-adds `L.control.zoom({ position: 'bottomright' })`.
- **File**: `frontend/src/map/MapManager.js` (L9–22)
- **Function**: `MapManager.init()`
- **Code**: `L.control.zoom({ position: 'bottomright' }).addTo(MapState.mapInstance);`
- **Simple explanation**: Moving the zoom buttons to `bottomright` keeps them from colliding with the left sidebar.

---

## Section 4: Safety Algorithm & Math Questions (Q151–Q200)

### Q151. [PRIORITY] How exactly is a 79% safety score calculated?
- **Answer**: `evaluateRouteSafety()` samples up to ~15 points (`sampleRate = Math.max(1, Math.floor(len / 15))`), scores 4 proximity/zone factors + derived `trafficScore`, applies deterministic `coordHash` perturbations, computes `baseScore = (lightingScore * 0.35) + (crowdScore * 0.25) + (policeScore * 0.20) + (transitScore * 0.10) + (trafficScore * 0.10)`, subtracts `highRiskPenalty` (`+30` per sample inside a risk radius), and clamps `Math.round(baseScore - highRiskPenalty)` to `[10, 99]`. A 79% score occurs when `Math.round(baseScore - highRiskPenalty) === 79` (e.g., `lighting=82, crowd=85, police=70, transit=65, traffic=77` → `28.7 + 21.25 + 14.0 + 6.5 + 7.7 = 78.15` + perturbation = `79`).
- **File**: `backend/src/services/safetyService.js` (L323–421)
- **Function**: `evaluateRouteSafety(coordinates, safetyData)`
- **Code**: `let baseScore = (lightingScore * 0.35) + (crowdScore * 0.25) + (policeScore * 0.20) + (transitScore * 0.10) + (trafficScore * 0.10); let finalScore = Math.max(10, Math.min(99, Math.round(baseScore - highRiskPenalty)));`
- **Simple explanation**: The score is a weighted average of lighting (35%), crowd (25%), police (20%), transit (10%), and traffic (10%), minus 30 points per sample inside a danger zone, clamped between 10 and 99.

### Q152. [PRIORITY] Is the crowd density data real-time?
- **Answer**: No. Crowd density comes either from hardcoded static arrays in `AP_CITIES_DATA` (for 7 AP cities) or from 3 synthetic zones generated relative to route endpoints in `getSafetyDataForRoute()`, with a deterministic `coordHash` offset (`[-7..+7]`) added in `evaluateRouteSafety()`.
- **File**: `backend/src/services/safetyService.js` (L24–195, L278–306, L404)
- **Function**: `getSafetyDataForRoute()`, `evaluateRouteSafety()`
- **Code**: `const crowdScore = Math.min(100, Math.max(10, Math.round(crowdScoreSum / samplesCount) + ((coordHash >> 3) % 15) - 7));`
- **Simple explanation**: Crowd density is simulated using static city zones or synthetic route-relative circles, not live sensor or cellular data.

### Q153. What are the exact weights of the five factors in the safety formula?
- **Answer**: Street Lighting: **35%** (`0.35`), Crowd Density: **25%** (`0.25`), Police Presence: **20%** (`0.20`), Public Transit: **10%** (`0.10`), Traffic Conditions: **10%** (`0.10`). Total = `1.00` (100%).
- **File**: `backend/src/services/safetyService.js` (L407)
- **Function**: `evaluateRouteSafety()`
- **Code**: `let baseScore = (lightingScore * 0.35) + (crowdScore * 0.25) + (policeScore * 0.20) + (transitScore * 0.10) + (trafficScore * 0.10);`
- **Simple explanation**: Lighting (35%), crowd (25%), and police (20%) make up 80% of the score, with transit and traffic at 10% each.

### Q154. How many cities are in `AP_CITIES_DATA` and which ones are they?
- **Answer**: Seven Andhra Pradesh cities: `vijayawada`, `visakhapatnam`, `kakinada`, `tirupati`, `guntur`, `nellore`, and `kurnool`.
- **File**: `backend/src/services/safetyService.js` (L24–195)
- **Function**: `AP_CITIES_DATA` constant
- **Code**: `const AP_CITIES_DATA = { vijayawada: {...}, visakhapatnam: {...}, kakinada: {...}, tirupati: {...}, guntur: {...}, nellore: {...}, kurnool: {...} };`
- **Simple explanation**: The static safety database covers seven major Andhra Pradesh cities: Vijayawada, Visakhapatnam, Kakinada, Tirupati, Guntur, Nellore, and Kurnool.

### Q155. What distance threshold determines if a route matches an `AP_CITIES_DATA` city?
- **Answer**: `getClosestAPCity()` checks `minDistanceSq < 0.08` (in squared degrees, roughly `sqrt(0.08) ≈ 0.283°` or ~31 km).
- **File**: `backend/src/services/safetyService.js` (L209–212)
- **Function**: `getClosestAPCity(lat, lng)`
- **Code**: `if (minDistanceSq < 0.08) { return closestCity; } return null;`
- **Simple explanation**: If the route's start point is within roughly 31 km (0.08 squared degrees) of one of the 7 city centers, it uses that city's dataset.

### Q156. What does `getSafetyDataForRoute()` generate when outside the 7 AP cities?
- **Answer**: It generates 2 police outposts (`start + (0.0011, -0.0007)`, `end - (0.0011, -0.0007)`), up to ~6–7 lighting points along the route, 2 transit stops, 3 crowd zones (2 busy, 1 quiet near `mid`), and 1 high-risk zone near `mid`.
- **File**: `backend/src/services/safetyService.js` (L229–320)
- **Function**: `getSafetyDataForRoute(routeCoords)`
- **Code**: `const numLights = 6; const interval = Math.max(1, Math.floor(len / numLights));`
- **Simple explanation**: Outside the 7 AP cities, it dynamically places synthetic police, lights, transit, crowd, and risk fixtures relative to the route's start, middle, and end.

### Q157. How is `sampleRate` computed in `evaluateRouteSafety()`?
- **Answer**: `const sampleRate = Math.max(1, Math.floor(coordinates.length / 15));` — so routes with >15 vertices sample roughly 15–30 evenly spaced points, and shorter routes sample every vertex.
- **File**: `backend/src/services/safetyService.js` (L332)
- **Function**: `evaluateRouteSafety()`
- **Code**: `const sampleRate = Math.max(1, Math.floor(coordinates.length / 15));`
- **Simple explanation**: It samples approximately 15 evenly spaced points along the polyline to keep scoring fast regardless of route length.

### Q158. What are the exact police proximity thresholds and point values?
- **Answer**: For each sampled coordinate, it finds `minPoliceDist` across all police stations: `< 200m` adds `+1.0` to `policePoints`, `< 450m` adds `+0.5`, otherwise `+0`.
- **File**: `backend/src/services/safetyService.js` (L340–346)
- **Function**: `evaluateRouteSafety()`
- **Code**: `if (minPoliceDist < 200) policePoints += 1.0; else if (minPoliceDist < 450) policePoints += 0.5;`
- **Simple explanation**: Sample points within 200m of a police station earn full credit (1.0), and within 450m earn half credit (0.5).

### Q159. What are the exact street lighting proximity thresholds and point values?
- **Answer**: `minLightDist < 120m` adds `+1.0` to `lightingPoints`, `< 250m` adds `+0.4`, otherwise `+0`.
- **File**: `backend/src/services/safetyService.js` (L349–355)
- **Function**: `evaluateRouteSafety()`
- **Code**: `if (minLightDist < 120) lightingPoints += 1.0; else if (minLightDist < 250) lightingPoints += 0.4;`
- **Simple explanation**: Sample points within 120m of a streetlight earn 1.0, and within 250m earn 0.4.

### Q160. What are the exact public transit proximity thresholds and point values?
- **Answer**: `minTransitDist < 200m` adds `+1.0` to `transitPoints`, `< 400m` adds `+0.4`, otherwise `+0`.
- **File**: `backend/src/services/safetyService.js` (L358–364)
- **Function**: `evaluateRouteSafety()`
- **Code**: `if (minTransitDist < 200) transitPoints += 1.0; else if (minTransitDist < 400) transitPoints += 0.4;`
- **Simple explanation**: Sample points within 200m of a bus/rail hub earn 1.0, and within 400m earn 0.4.

### Q161. How is `coordCrowdScore` calculated for each sampled point?
- **Answer**: `activeCrowdValue` defaults to `50`; if `coord` is within `zone.radius` of a crowd zone, `activeCrowdValue = zone.value`. Then `< 35` → `15`, `>= 75` → `95`, `>= 50` → `85`, else `50`.
- **File**: `backend/src/services/safetyService.js` (L366–385)
- **Function**: `evaluateRouteSafety()`
- **Code**: `if (activeCrowdValue < 35) coordCrowdScore = 15; else if (activeCrowdValue >= 75) coordCrowdScore = 95; else if (activeCrowdValue >= 50) coordCrowdScore = 85; else coordCrowdScore = 50;`
- **Simple explanation**: Quiet zones (`<35`) score 15, busy zones (`>=75`) score 95, and points outside any zone default to `50` which maps to 85.

### Q162. What subtle quirk exists with the default `activeCrowdValue = 50`?
- **Answer**: Because `activeCrowdValue` initializes to `50` and `>= 50` maps to `85`, any point outside every crowd zone receives a high crowd score of `85` instead of a neutral `50`.
- **File**: `backend/src/services/safetyService.js` (L367, L380–381)
- **Function**: `evaluateRouteSafety()`
- **Code**: `let activeCrowdValue = 50; ... else if (activeCrowdValue >= 50) { coordCrowdScore = 85; }`
- **Simple explanation**: Points outside any defined crowd zone still default to 50 and get mapped to a generous 85 crowd score.

### Q163. How does `highRiskPenalty` work when a route passes through a danger zone?
- **Answer**: For every sampled coordinate inside `zone.radius` (`dist < zone.radius`), `highRiskPenalty += 30` is accumulated and subtracted directly from `baseScore` (not weighted).
- **File**: `backend/src/services/safetyService.js` (L387–393, L408)
- **Function**: `evaluateRouteSafety()`
- **Code**: `if (dist < zone.radius) { highRiskPenalty += 30; } ... let finalScore = Math.round(baseScore - highRiskPenalty);`
- **Simple explanation**: Every sampled point falling inside a red danger zone subtracts 30 points directly from the final route score.

### Q164. How is `trafficScore` computed in `evaluateRouteSafety()`?
- **Answer**: It is derived mathematically from `crowdScore` plus a `coordHash` perturbation: `Math.max(10, Math.min(95, Math.round(90 - (crowdScore * 0.15)) + ((coordHash >> 4) % 9) - 4))`.
- **File**: `backend/src/services/safetyService.js` (L405)
- **Function**: `evaluateRouteSafety()`
- **Code**: `const trafficScore = Math.max(10, Math.min(95, Math.round(90 - (crowdScore * 0.15)) + ((coordHash >> 4) % 9) - 4));`
- **Simple explanation**: Traffic score is not from a traffic API; it is simply `90 - 15% of crowdScore` plus a small hash offset.

### Q165. How is `coordHash` calculated and why is it used?
- **Answer**: `coordHash = Math.round((Math.abs(startLat + endLat) + Math.abs(startLng + endLng)) * 100000)`. It adds deterministic, repeatable perturbations so different routes don't all produce identical round numbers, while the same route always scores identically.
- **File**: `backend/src/services/safetyService.js` (L396–399)
- **Function**: `evaluateRouteSafety()`
- **Code**: `const coordHash = Math.round((latSum + lngSum) * 100000); const perturbation = (coordHash % 16) - 8;`
- **Simple explanation**: `coordHash` hashes the start and end coordinates to add repeatable, deterministic variation to each factor score.

### Q166. What are the exact perturbation ranges for each of the 5 safety factors?
- **Answer**: Lighting: `[-8, +7]` (`% 16 - 8`), Police: `[-5, +5]` (`(>>1) % 11 - 5`), Transit: `[-6, +6]` (`(>>2) % 13 - 6`), Crowd: `[-7, +7]` (`(>>3) % 15 - 7`), Traffic: `[-4, +4]` (`(>>4) % 9 - 4`).
- **File**: `backend/src/services/safetyService.js` (L399–405)
- **Function**: `evaluateRouteSafety()`
- **Code**: `((coordHash >> 1) % 11) - 5`
- **Simple explanation**: Each factor receives a small deterministic jitter between ±4 and ±8 points derived from bit-shifted `coordHash`.

### Q167. What are the min/max clamping bounds for individual factors vs the final score?
- **Answer**: `lightingScore`, `transitScore`, `crowdScore`: `[10, 100]`; `policeScore`: `[5, 100]`; `trafficScore`: `[10, 95]`; `finalScore`: `[10, 99]`.
- **File**: `backend/src/services/safetyService.js` (L401–409)
- **Function**: `evaluateRouteSafety()`
- **Code**: `finalScore = Math.max(10, Math.min(99, finalScore));`
- **Simple explanation**: Individual factors clamp between 5–10 and 95–100, while the overall route score is always clamped between 10% and 99%.

### Q168. Why can't a route ever achieve a 100% safety score?
- **Answer**: Line 409 explicitly caps `finalScore` at `99` (`Math.min(99, finalScore)`) so SafePath never claims a route is 100% risk-free.
- **File**: `backend/src/services/safetyService.js` (L409)
- **Function**: `evaluateRouteSafety()`
- **Code**: `finalScore = Math.max(10, Math.min(99, finalScore));`
- **Simple explanation**: The score is intentionally capped at 99% because no route can ever be guaranteed 100% safe.

### Q169. What happens if two crowd zones overlap at the same sampled coordinate?
- **Answer**: `crowd.forEach(...)` iterates in array order and overwrites `activeCrowdValue = zone.value` for each matching zone, so the **last** matching zone in the array wins.
- **File**: `backend/src/services/safetyService.js` (L368–373)
- **Function**: `evaluateRouteSafety()`
- **Code**: `crowd.forEach(zone => { if (dist < zone.radius) activeCrowdValue = zone.value; });`
- **Simple explanation**: If crowd circles overlap, the last matching zone in the list sets the crowd value for that point.

### Q170. What happens if two risk zones overlap at the same sampled coordinate?
- **Answer**: Unlike `crowd`, `risk.forEach(...)` accumulates `highRiskPenalty += 30` for **every** matching risk zone, so overlapping risk zones stack `-30` penalties.
- **File**: `backend/src/services/safetyService.js` (L388–393)
- **Function**: `evaluateRouteSafety()`
- **Code**: `risk.forEach(zone => { if (dist < zone.radius) highRiskPenalty += 30; });`
- **Simple explanation**: Overlapping danger zones stack a 30-point penalty for each zone the sample point intersects.

### Q171. How does `lightingPoints / samplesCount * 100` work?
- **Answer**: Each sample contributes up to `1.0` point, so `lightingPoints / samplesCount` is the fraction of well-lit samples (`0.0` to `1.0`), multiplied by `100` to form a percentage before perturbation.
- **File**: `backend/src/services/safetyService.js` (L401)
- **Function**: `evaluateRouteSafety()`
- **Code**: `Math.round((lightingPoints / samplesCount) * 100) + perturbation`
- **Simple explanation**: It averages the 0–1 lighting proximity points across all sampled coordinates and scales to 0–100.

### Q172. Why are `AP_CITIES_DATA` risk zones smaller in radius (65–110m) than crowd zones (110–180m)?
- **Answer**: Risk zones represent localized dark alleys or isolated strips (`radius: 65` to `110`), whereas crowd zones represent major junctions, bazaars, and beaches (`radius: 110` to `180`).
- **File**: `backend/src/services/safetyService.js` (L45–52, L73–80)
- **Function**: `AP_CITIES_DATA`
- **Code**: `{ id: "v_r1", radius: 65, ... }`, `{ id: "viz_c1", radius: 180, ... }`
- **Simple explanation**: Danger zones model tight alleys (65–110m), while crowd zones cover wider commercial hubs (110–180m).

### Q173. Does `evaluateRouteSafety()` differentiate between `riskLevel: "High"` and `riskLevel: "Medium"`?
- **Answer**: No. Line 390–392 applies the exact same `highRiskPenalty += 30` whenever `dist < zone.radius`, ignoring `zone.riskLevel`.
- **File**: `backend/src/services/safetyService.js` (L388–393)
- **Function**: `evaluateRouteSafety()`
- **Code**: `if (dist < zone.radius) { highRiskPenalty += 30; }`
- **Simple explanation**: Both Medium and High risk zones currently apply the exact same 30-point penalty per intersecting sample.

### Q174. How does `getFallbackRoutes()` ensure `Safest Route` scores higher than `Fastest Route` and `Alternative Route`?
- **Answer**: It uses higher base floors for `safestBreakdown` (`65/55/60/50/45`) than `fastestBreakdown` (`40/30/45/35/50`) and `altBreakdown` (`25/15/30/20/30`), then applies the same `0.35/0.25/0.20/0.10/0.10` weights.
- **File**: `backend/src/services/routingService.js` (L193–260)
- **Function**: `getFallbackRoutes(source, dest)`
- **Code**: `lighting: Math.min(100, Math.max(40, 65 + (coordHash % 35)))`
- **Simple explanation**: Fallback routes guarantee the Safest route scores highest by giving it higher baseline floors before hashing.

### Q175. What happens if `coordinates` passed to `evaluateRouteSafety()` is an empty array?
- **Answer**: `coordinates[0][0]` at line 396 would throw a `TypeError` (`Cannot read properties of undefined`), though `calculateRoutes()` and `getSafetyDataForRoute()` ensure routes have `>= 2` points.
- **File**: `backend/src/services/safetyService.js` (L396)
- **Function**: `evaluateRouteSafety()`
- **Code**: `const latSum = Math.abs(coordinates[0][0] + coordinates[coordinates.length - 1][0]);`
- **Simple explanation**: `evaluateRouteSafety` assumes at least 1 coordinate exists because the caller already checked route length.

### Q176. How are the 5-level safety pills on the UI mapped to `route.safetyScore`?
- **Answer**: In `displaySafetyBreakdown()`: `< 50` → `'danger-level'` (`High Risk Area`), `< 80` → `'caution-level'` (`Caution Advised`), `>= 80` → `'safe-level'` (`Safe Corridor`).
- **File**: `frontend/src/main.js` (L564–576)
- **Function**: `displaySafetyBreakdown(route)`
- **Code**: `if (route.safetyScore < 50) ... else if (route.safetyScore < 80) ...`
- **Simple explanation**: Overall route status pills switch at 50 and 80: High Risk (<50), Caution (50–79), and Safe Corridor (80+).

### Q177. Does time of day (day vs. night) affect the safety score calculation?
- **Answer**: No. `evaluateRouteSafety()` does not read `new Date().getHours()` or any time-of-day parameter; a route produces the exact same score at 2 PM and 2 AM.
- **File**: `backend/src/services/safetyService.js` (L323–421)
- **Function**: `evaluateRouteSafety()`
- **Code**: No `Date` usage in `safetyService.js`
- **Simple explanation**: The current algorithm is time-invariant and scores routes the same way during day and night.

### Q178. Why does `getSafetyDataForRoute()` place `ap_dl` lighting points every `floor(len / 6)` vertices outside AP cities?
- **Answer**: Dividing `len` by `numLights = 6` spaces ~6–7 synthetic streetlights evenly along the route polyline, offset slightly by `(+0.00008, -0.00008)` degrees (~12m) so they sit beside the road.
- **File**: `backend/src/services/safetyService.js` (L250–261)
- **Function**: `getSafetyDataForRoute()`
- **Code**: `coords: [pt[0] + 0.00008, pt[1] - 0.00008]`
- **Simple explanation**: Outside the 7 AP cities, it places ~6 synthetic lamp posts evenly along the route offset slightly to the side of the path.

### Q179. In `AP_CITIES_DATA`, how many fixtures does Vijayawada have?
- **Answer**: Vijayawada has 4 police stations (`v_p1`–`v_p4`), 4 lighting corridors (`v_l1`–`v_l4`), 3 transit hubs (`v_t1`–`v_t3`), 3 crowd zones (`v_c1`–`v_c3`), and 2 risk zones (`v_r1`–`v_r2`).
- **File**: `backend/src/services/safetyService.js` (L25–53)
- **Function**: `AP_CITIES_DATA.vijayawada`
- **Code**: `center: [16.5062, 80.6480]`
- **Simple explanation**: Vijayawada has the richest dataset with 4 police, 4 lighting, 3 transit, 3 crowd, and 2 risk fixtures.

### Q180. Why does `createSimulatedAlternative()` subtract `-10` from `safetyScore` even after running `evaluateRouteSafety()`?
- **Answer**: To ensure the simulated alternative is clearly differentiated from the primary route (and ranked lower than Safest Route), it forces `Math.max(15, safetyEvaluation.score - 10)` and degrades each breakdown factor.
- **File**: `backend/src/services/routingService.js` (L104–120)
- **Function**: `createSimulatedAlternative()`
- **Code**: `safetyScore: Math.max(15, safetyEvaluation.score - 10)`
- **Simple explanation**: It applies an artificial 10-point reduction so the simulated alternative doesn't tie with or beat the primary route.

### Q181. How does `getDistance()` handle floating-point edge cases?
- **Answer**: It uses standard `Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))`, which is numerically stable for small distances unlike `Math.asin` near antipodal points.
- **File**: `backend/src/services/safetyService.js` (L11–15)
- **Function**: `getDistance(c1, c2)`
- **Code**: `const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));`
- **Simple explanation**: Using `atan2` avoids numerical precision loss for short pedestrian distances.

### Q182. Why does `evaluateRouteSafety()` cap `samplesCount` around 15 instead of checking every vertex?
- **Answer**: Full OSRM geometries can contain hundreds of vertices; sampling ~15 points keeps `O(samples * fixtures)` distance loops fast (<1 ms) per route.
- **File**: `backend/src/services/safetyService.js` (L332–337)
- **Function**: `evaluateRouteSafety()`
- **Code**: `const sampleRate = Math.max(1, Math.floor(coordinates.length / 15));`
- **Simple explanation**: Sampling ~15 points keeps safety scoring sub-millisecond even on long routes with hundreds of vertices.

### Q183. What is the maximum possible `highRiskPenalty` on a route?
- **Answer**: There is no explicit cap on `highRiskPenalty` itself (`+30` per sample per zone), but `finalScore` is clamped at a minimum of `10` (`Math.max(10, ...)`).
- **File**: `backend/src/services/safetyService.js` (L391, L409)
- **Function**: `evaluateRouteSafety()`
- **Code**: `finalScore = Math.max(10, Math.min(99, finalScore));`
- **Simple explanation**: Even if multiple samples hit danger zones, the final score never drops below 10%.

### Q184. How does `RouteCardComponent` decide when a score is `badge-caution` vs `badge-safe`?
- **Answer**: `safetyScore < 50` is `badge-danger`, `50 <= safetyScore < 80` is `badge-caution`, and `safetyScore >= 80` is `badge-safe`.
- **File**: `frontend/src/components/RouteCardComponent.js` (L15–17)
- **Function**: `RouteCardComponent.render()`
- **Code**: `let scoreClass = "badge-safe"; if (route.safetyScore < 50) scoreClass = "badge-danger"; else if (route.safetyScore < 80) scoreClass = "badge-caution";`
- **Simple explanation**: A 79% score gets the yellow `badge-caution` class, while 80% gets the green `badge-safe` class.

### Q185. Why does `getScoreColor()` in `main.js` use `> 75` and `> 45` instead of `>= 80` and `>= 50`?
- **Answer**: `getScoreColor()` (L595–599) was written with `> 75` (green) and `> 45` (amber) for individual factor progress bars, whereas `displaySafetyBreakdown` and `RouteCardComponent` use `80`/`50` for overall route scores.
- **File**: `frontend/src/main.js` (L595–599)
- **Function**: `getScoreColor(score)`
- **Code**: `if (score > 75) return 'var(--color-safe)'; if (score > 45) return 'var(--color-caution)'; return 'var(--color-danger)';`
- **Simple explanation**: Individual factor bars turn green above 75 and red at 45 or below, slightly more lenient than the 80/50 overall route thresholds.

### Q186. What happens if `route.breakdown` is missing when `displaySafetyBreakdown()` is called?
- **Answer**: Line 555 guards `if (!route || !route.breakdown) return;`, preventing a `TypeError`.
- **File**: `frontend/src/main.js` (L555)
- **Function**: `displaySafetyBreakdown(route)`
- **Code**: `if (!route || !route.breakdown) return;`
- **Simple explanation**: An early return guard prevents crashes if a route object lacks a `breakdown` property.

### Q187. How are `policePoints`, `lightingPoints`, and `transitPoints` normalized?
- **Answer**: Each is divided by `samplesCount` and multiplied by `100`, so if every sampled point is within the inner radius (`200m` police/transit, `120m` lighting), the pre-perturbation score is `100`.
- **File**: `backend/src/services/safetyService.js` (L401–403)
- **Function**: `evaluateRouteSafety()`
- **Code**: `Math.round((policePoints / samplesCount) * 100)`
- **Simple explanation**: Total proximity points are divided by the number of sampled points to yield a 0–100% average.

### Q188. Why can `lightingScore` be `10` even when `lightingPoints === 0`?
- **Answer**: Line 401 clamps with `Math.max(10, ...)` so even an unlit route has a floor of 10 rather than 0.
- **File**: `backend/src/services/safetyService.js` (L401)
- **Function**: `evaluateRouteSafety()`
- **Code**: `const lightingScore = Math.min(100, Math.max(10, ...));`
- **Simple explanation**: All factor scores have a minimum floor (10 for lighting/transit/crowd/traffic, 5 for police) so bars are never completely empty.

### Q189. In `AP_CITIES_DATA`, what is the `value` field on crowd zones used for?
- **Answer**: `zone.value` (ranging `80–92` in `AP_CITIES_DATA` and `28–88` in dynamic fallback) is compared against `< 35`, `>= 50`, and `>= 75` to pick `coordCrowdScore` (`15`, `50`, `85`, or `95`).
- **File**: `backend/src/services/safetyService.js` (L45–47, L370–384)
- **Function**: `evaluateRouteSafety()`
- **Code**: `if (dist < zone.radius) { activeCrowdValue = zone.value; }`
- **Simple explanation**: Each crowd zone's numeric `value` (0–100) is bucketed into one of four discrete crowd safety scores (15, 50, 85, or 95).

### Q190. Why is `crowd` positively weighted (`0.25`) in SafePath's safety score?
- **Answer**: In personal safety navigation, populated commercial/transit areas (`High` crowd, `value >= 75` → `95`) provide "eyes on the street" and deter crime, whereas isolated areas (`Low` crowd, `value < 35` → `15`) score poorly.
- **File**: `backend/src/services/safetyService.js` (L376–384, L407)
- **Function**: `evaluateRouteSafety()`
- **Code**: `if (activeCrowdValue < 35) coordCrowdScore = 15; else if (activeCrowdValue >= 75) coordCrowdScore = 95;`
- **Simple explanation**: SafePath treats higher pedestrian presence as safer because busy, populated streets reduce isolation risk.

### Q191. Why does `getSafetyDataForRoute()` place `ap_dr1` (Quiet Canal Bypass) near `mid`?
- **Answer**: Outside the 7 AP cities, `getSafetyDataForRoute()` puts a synthetic high-risk zone at `[mid[0] + 0.0004, mid[1] - 0.0004]` (~60m from the route midpoint) so users can still see danger zone markers on the map anywhere in the world.
- **File**: `backend/src/services/safetyService.js` (L308–317)
- **Function**: `getSafetyDataForRoute()`
- **Code**: `coords: [mid[0] + 0.0004, mid[1] - 0.0004], radius: 65, riskLevel: "High"`
- **Simple explanation**: Placing a synthetic hazard near the midpoint ensures the heatmap and danger-zone UI work even outside the 7 pre-mapped cities.

### Q192. What happens to `sampleRate` if a route has 14 coordinates?
- **Answer**: `Math.floor(14 / 15)` is `0`, and `Math.max(1, 0)` returns `1`, so all 14 coordinates are sampled.
- **File**: `backend/src/services/safetyService.js` (L332)
- **Function**: `evaluateRouteSafety()`
- **Code**: `const sampleRate = Math.max(1, Math.floor(coordinates.length / 15));`
- **Simple explanation**: Any route with fewer than 15 points has every single vertex evaluated.

### Q193. How does `JourneyController` trigger proximity alerts for safety zones?
- **Answer**: `checkProximityMilestones()` checks Haversine distance from the current simulated coordinate to `police` (`<100m`), `lighting` (`<80m`), and `transit` (`<80m`) items, firing `onAlert()` and adding a feed item.
- **File**: `frontend/src/tracking/JourneyController.js` (L151–181)
- **Function**: `JourneyController.checkProximityMilestones()`
- **Code**: `if (dist < 100 && !station.triggered)`
- **Simple explanation**: As the simulated marker passes within 80–100m of safety assets, it logs live security feed alerts.

### Q194. Does `JourneyController.checkProximityMilestones()` alert the user when entering a `risk` danger zone?
- **Answer**: No. Line 153 destructures `{ police = [], lighting = [], transit = [] } = safetyData`, omitting `risk` and `crowd` zones from proximity alerts.
- **File**: `frontend/src/tracking/JourneyController.js` (L153)
- **Function**: `JourneyController.checkProximityMilestones()`
- **Code**: `const { police = [], lighting = [], transit = [] } = safetyData;`
- **Simple explanation**: Currently, proximity alerts only notify on police, lighting, and transit hubs, not danger zones.

### Q195. Why does `routingService.js` re-evaluate `altCoords` with `evaluateRouteSafety()` in `createSimulatedAlternative()` if it then subtracts `-10`?
- **Answer**: Calling `evaluateRouteSafety(altCoords, safetyData)` produces realistic relative breakdown values for the shifted geometry, and subtracting `10` guarantees it ranks below the primary route.
- **File**: `backend/src/services/routingService.js` (L104–120)
- **Function**: `createSimulatedAlternative()`
- **Code**: `const safetyEvaluation = evaluateRouteSafety(altCoords, safetyData);`
- **Simple explanation**: It scores the shifted coordinates first for realistic breakdown numbers, then applies a penalty so it stays ranked as an alternative.

### Q196. How does `AP_CITIES_DATA` represent coordinates?
- **Answer**: Every `center` and fixture `coords` in `AP_CITIES_DATA` is stored as `[latitude, longitude]` (e.g., Vijayawada `[16.5062, 80.6480]`), matching Leaflet and `getDistance()`.
- **File**: `backend/src/services/safetyService.js` (L26–195)
- **Function**: `AP_CITIES_DATA`
- **Code**: `center: [16.5062, 80.6480]`
- **Simple explanation**: All safety fixtures are stored in `[lat, lng]` order to match Leaflet directly.

### Q197. What is the squared-degree threshold `0.08` approximately equal to in kilometers?
- **Answer**: `sqrt(0.08) ≈ 0.2828` degrees. At ~111 km per degree of latitude, that is roughly **31.4 km** radius around each of the 7 AP city centers.
- **File**: `backend/src/services/safetyService.js` (L209)
- **Function**: `getClosestAPCity()`
- **Code**: `if (minDistanceSq < 0.08)`
- **Simple explanation**: `0.08` squared degrees corresponds to roughly a 31 km radius around each city center.

### Q198. Why does `getClosestAPCity()` avoid `Math.sqrt()`?
- **Answer**: Since `a < b` iff `a^2 < b^2` for positive distances, comparing `distSq < 0.08` finds the minimum without calling `Math.sqrt()` on every city.
- **File**: `backend/src/services/safetyService.js` (L19–21, L202–209)
- **Function**: `getDegreeDistanceSq()`, `getClosestAPCity()`
- **Code**: `if (distSq < minDistanceSq) { minDistanceSq = distSq; closestCity = cityName; }`
- **Simple explanation**: Comparing squared distances avoids unnecessary square-root calculations while preserving exact ordering.

### Q199. What happens if `route.safetyScore` is `79` vs `80` in the UI?
- **Answer**: `79%` renders with `.badge-caution` (amber) and `"Caution Advised"`, whereas `80%` renders with `.badge-safe` (green) and `"Safe Corridor"`.
- **File**: `frontend/src/components/RouteCardComponent.js` (L15–17), `frontend/src/main.js` (L567–573)
- **Function**: `RouteCardComponent.render()`, `displaySafetyBreakdown()`
- **Code**: `else if (route.safetyScore < 80) scoreClass = "badge-caution";`
- **Simple explanation**: 80% is the exact cutoff where a route changes from yellow "Caution Advised" to green "Safe Corridor".

### Q200. How does `safetyService.js` handle `routeCoords` that start in Vijayawada and end in Guntur?
- **Answer**: `getClosestAPCity(start[0], start[1])` matches `vijayawada`, so only Vijayawada's fixtures are used; Guntur's fixtures are not merged in.
- **File**: `backend/src/services/safetyService.js` (L222–227)
- **Function**: `getSafetyDataForRoute()`
- **Code**: `const start = routeCoords[0]; const apCityKey = getClosestAPCity(start[0], start[1]);`
- **Simple explanation**: Inter-city routes only load fixtures for the starting city, not the destination city.

---

## Section 5: Architecture & Software Engineering Questions (Q201–Q230)

### Q201. What architectural pattern does the SafePath backend follow?
- **Answer**: A 3-layer Express MVC/Service pattern: `routes/api.js` (routing + validation middleware) → `controllers/` (HTTP request/response & status codes) → `services/` (business logic, external API proxies, caching, scoring).
- **File**: `backend/src/routes/api.js`, `backend/src/controllers/`, `backend/src/services/`
- **Function**: Layered module separation
- **Code**: `router.post('/routes', validateBodyParams(['source', 'destination']), routingController.getRoutes);`
- **Simple explanation**: The backend separates HTTP routing, request/response controllers, and core business logic services into distinct layers.

### Q202. Why does SafePath proxy Nominatim and OSRM through the Node.js backend instead of calling them directly from the browser?
- **Answer**: Proxying lets the server attach a compliant `User-Agent` header (browsers forbid setting `User-Agent` in `fetch`), share a 1-hour/5-minute server-side cache across users, enforce timeouts, and provide offline fallback routes.
- **File**: `backend/src/services/geocodeService.js` (L9–13), `backend/src/services/routingService.js` (L42–87)
- **Function**: `searchAddress()`, `calculateRoutes()`
- **Code**: `const NOMINATIM_HEADERS = { 'User-Agent': 'SafeRouteNavigator/1.0 ...' };`
- **Simple explanation**: Proxying through Node.js lets us set Nominatim's required `User-Agent`, share caches, and return fallback routes if OSRM fails.

### Q203. How does the frontend achieve zero-framework modularity?
- **Answer**: It uses native browser ES6 modules (`<script type="module" src="/src/main.js">`) organized into `state/`, `config/`, `services/`, `map/`, `routing/`, `tracking/`, `sos/`, `components/`, `i18n/`, and `chat/`.
- **File**: `frontend/index.html` (L417), `frontend/src/main.js` (L1–18)
- **Function**: ES6 `import`/`export` modules
- **Code**: `import { RouteController } from './routing/RouteController.js';`
- **Simple explanation**: Instead of React or Angular, the frontend uses clean native ES6 modules split by feature and responsibility.

### Q204. Why is `ChatWidget.js` completely decoupled from `main.js`?
- **Answer**: `main.js` only imports `{ mount as mountChat } from './chat/ChatWidget.js'` and calls `mountChat()` once; `ChatWidget` manages its own DOM (`#sp-chat-root`), state, `faqData.js`, and `ChatController.js`.
- **File**: `frontend/src/main.js` (L18, L56), `frontend/src/chat/ChatWidget.js` (L27)
- **Function**: `mount()`
- **Code**: `mountChat();`
- **Simple explanation**: The FAQ chatbot is a standalone plugin module that mounts itself with a single `mountChat()` call.

### Q205. What happens to user data if `localStorage` is cleared or disabled?
- **Answer**: `SOSController.initContacts()` re-seeds `DEFAULT_CONTACTS`, while `safepath_sos_logs`, `safepath_recent_searches`, and `safepath_active_journey` are lost; `GeocodingService` wraps `localStorage` calls in `try/catch` to avoid crashes in private mode.
- **File**: `frontend/src/sos/SOSController.js` (L5–8), `frontend/src/services/GeocodingService.js` (L78–99)
- **Function**: `initContacts()`, `getRecentSearches()`
- **Code**: `try { return JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || '[]'); } catch (e) { return []; }`
- **Simple explanation**: Clearing storage resets contacts to the 4 defaults and wipes SOS history, recent searches, and any paused journey.

### Q206. What is the single-server deployment model in `backend/src/server.js`?
- **Answer**: Express serves both the static `frontend/dist` (or `frontend/`) SPA on `/` and the REST API on `/api/v1` from a single port (`5000`), eliminating cross-origin issues in production.
- **File**: `backend/src/server.js` (L28–59, L65)
- **Function**: Express static + API server
- **Code**: `app.use(express.static(staticPath)); app.use('/api/v1', apiRouter);`
- **Simple explanation**: One Node/Express process serves both the UI and the API on port 5000, simplifying deployment.

### Q207. Why are `frontend/src/state/State.js` objects mutated directly rather than using Redux/getters?
- **Answer**: Direct property mutation on exported singleton objects (`MapState.sourceCoords = coords`) keeps the codebase dependency-free and fast for an educational prototype, though it offers no reactive subscriptions.
- **File**: `frontend/src/state/State.js` (L1–53), `frontend/src/main.js` (L458)
- **Function**: `MapState`, `RouteState`, `JourneyState`, `SOSState`, `AppState`
- **Code**: `MapState.sourceCoords = coords;`
- **Simple explanation**: Mutating plain singleton state objects avoids framework boilerplate, with controllers manually triggering UI re-renders.

### Q208. What security risks exist with `CORS_ORIGIN=*` in `server.js`?
- **Answer**: Allowing `*` lets any external website make browser requests to `/api/v1/geocode/*` and `/api/v1/routes`, potentially exhausting SafePath's Nominatim/OSRM quotas or memory caches.
- **File**: `backend/src/server.js` (L18–22), `backend/.env` (L4)
- **Function**: `cors()` middleware
- **Code**: `origin: process.env.CORS_ORIGIN || '*'`
- **Simple explanation**: Wildcard CORS lets any third-party site piggyback on our geocoding and routing proxy endpoints.

### Q209. Where does potential XSS risk exist in the frontend?
- **Answer**: `LayerManager.js` (L35, L41, L54, L69, L87, L101), `RouteCardComponent.js` (L23), `ChatWidget.js` (L289), and `main.js` (`addAlertToFeed` L785) interpolate strings into `innerHTML` without HTML escaping.
- **File**: `frontend/src/main.js` (L785), `frontend/src/chat/ChatWidget.js` (L289)
- **Function**: `addAlertToFeed()`, `onSupportSubmit()`
- **Code**: ``div.innerHTML = `<i class="fa-solid ${icon}"></i><span>${msg}</span>`;``
- **Simple explanation**: Several UI helpers use `innerHTML` with dynamic strings, which should be escaped or switched to `textContent` if untrusted data is ever introduced.

### Q210. How does `SOSController.initContacts()` handle legacy or malformed contact numbers in `localStorage`?
- **Answer**: It parses `safepath_contacts` and auto-migrates `"Mom"` or `"Security"` entries that fail `/^[6-9]\d{9}$/`, as well as normalizing `"112"`/`"+91100"` to `"100"` and `"1091"`/`"+91181"` to `"181"`.
- **File**: `frontend/src/sos/SOSController.js` (L10–36)
- **Function**: `SOSController.initContacts()`
- **Code**: `if (c.name.toLowerCase() === "mom" && !/^[6-9]\d{9}$/.test(c.phone)) { c.phone = "9876543210"; modified = true; }`
- **Simple explanation**: On startup, it automatically repairs older or invalid default contact phone numbers stored in `localStorage`.

### Q211. Why does `CacheService` use FIFO eviction instead of LRU?
- **Answer**: `this.cache.keys().next().value` deletes the oldest *inserted* key when `size >= 1000`, without refreshing key order on `get()`, so even a frequently accessed route is evicted after 1,000 new entries.
- **File**: `backend/src/services/cacheService.js` (L36–39)
- **Function**: `CacheService.set()`
- **Code**: `const firstKey = this.cache.keys().next().value; this.cache.delete(firstKey);`
- **Simple explanation**: It evicts the oldest inserted entry rather than the least recently used one, keeping the cache implementation under 60 lines.

### Q212. What happens to expired entries in `cacheService` if they are never requested again?
- **Answer**: Because there is no periodic `setInterval` cleanup, expired entries remain in the `Map` until either requested via `get()` or evicted when `size >= 1000`.
- **File**: `backend/src/services/cacheService.js` (L13–43)
- **Function**: `CacheService.get()`, `CacheService.set()`
- **Code**: `if (Date.now() > entry.expiry) { this.cache.delete(key); ... }`
- **Simple explanation**: Expired items are cleaned up lazily on read or when the 1,000-entry cap is reached.

### Q213. Why does `frontend/package.json` list `"safepath-navigator": "file:.."` as a dependency?
- **Answer**: It links the root workspace package (`..`) into `frontend/`, though the frontend source files in `frontend/src/` only import local relative modules and browser globals (`L`).
- **File**: `frontend/package.json` (L14–16)
- **Function**: `dependencies`
- **Code**: `"safepath-navigator": "file:.."`
- **Simple explanation**: It references the parent root package, though the actual frontend runtime only uses local ES6 modules and Leaflet CDN.

### Q214. How is separation of concerns maintained between `RouteController` and `RouteRenderer`?
- **Answer**: `RouteController` handles state updates (`RouteState`), API calls (`RoutingService`), and map bounds, while `RouteRenderer` only draws and clears Leaflet `L.polyline` layers.
- **File**: `frontend/src/routing/RouteController.js`, `frontend/src/routing/RouteRenderer.js`
- **Function**: `RouteController.findRoutes()`, `RouteRenderer.drawRoutes()`
- **Code**: `RouteRenderer.drawRoutes(routes, defaultSelectedId, onRouteSelected);`
- **Simple explanation**: `RouteController` orchestrates data and state, while `RouteRenderer` is purely responsible for drawing polylines on Leaflet.

### Q215. How does `api.js` structure its validation and error handling?
- **Answer**: Routes attach `validateQueryParams` or `validateBodyParams` middleware before the controller, and controllers wrap async calls in `try/catch`, forwarding unexpected errors to `errorHandler` via `next(error)`.
- **File**: `backend/src/routes/api.js`, `backend/src/controllers/routingController.js` (L35–42)
- **Function**: Middleware + Controller pattern
- **Code**: `catch (error) { if (error.statusCode) return res.status(error.statusCode)...; next(error); }`
- **Simple explanation**: Middleware validates inputs upfront, and controllers forward unexpected exceptions to Express's global error handler.

### Q216. Why does `faqData.js` contain outdated details compared to the actual code?
- **Answer**: `faqData.js` was written as static help copy and wasn't updated when `main.js` changed the SOS countdown to `3s` (FAQ says `5s`), `i18n.js` expanded to `5` languages (FAQ says `3`), and the app was renamed from `SafeRoute` to `SafePath`.
- **File**: `frontend/src/chat/faqData.js` (L44, L76, L125), `frontend/src/main.js` (L835)
- **Function**: `FAQ_CATEGORIES`
- **Code**: `SOSController.startCountdown(3, ...)` vs FAQ `"5-second countdown"`
- **Simple explanation**: Static FAQ copy drifted from the code when countdown duration, language count, and branding were updated.

### Q217. What happens if `navigator.clipboard` is unavailable (e.g., non-HTTPS or older browser)?
- **Answer**: `shareLiveJourneyLink()` falls back to creating a hidden `<textarea>`, calling `.select()`, and executing `document.execCommand('copy')`.
- **File**: `frontend/src/main.js` (L808–823)
- **Function**: `shareLiveJourneyLink()`
- **Code**: `document.execCommand('copy'); document.body.removeChild(textArea);`
- **Simple explanation**: If the modern Clipboard API isn't available (like on plain HTTP), it falls back to a hidden textarea copy trick.

### Q218. How does `ToastComponent` prevent overlapping or stuck notifications?
- **Answer**: `ToastComponent.show(msg, duration)` displays `#toast-banner` with `#toast-message` and sets a timeout to hide it automatically after the specified duration.
- **File**: `frontend/src/main.js` (L132–133, L527), `frontend/index.html` (L363–366)
- **Function**: `ToastComponent.show()`
- **Code**: `ToastComponent.show(\`Found \${routes.length} route(s). Safest route selected.\`);`
- **Simple explanation**: A single shared toast banner displays transient status messages and auto-hides after a few seconds.

### Q219. Why is `endJourneyTracking()` in `main.js` purely client-side?
- **Answer**: `endJourneyTracking()` calls `JourneyController.stop()` (clearing the timer, marker, and `localStorage`) and swaps `#tracking-active` for `#tracking-inactive`, without sending a `DELETE` or `PATCH` request to `/api/v1/journeys/:id`.
- **File**: `frontend/src/main.js` (L790–795)
- **Function**: `endJourneyTracking()`
- **Code**: `JourneyController.stop(); if (trackingInactive) trackingInactive.style.display = 'block';`
- **Simple explanation**: Ending a journey only stops the local simulation and doesn't notify the backend to mark the shared link as ended.

### Q220. How does `sharingService.js` avoid ID collisions?
- **Answer**: It generates 6 random base-36 characters (`36^6 ≈ 2.17 billion` combinations) prefixed with `TRK-`, though it does not check `activeTrips.has(id)` before `set()`.
- **File**: `backend/src/services/sharingService.js` (L7–17)
- **Function**: `registerSharedJourney()`
- **Code**: `const tripId = Math.random().toString(36).substring(2, 8).toUpperCase();`
- **Simple explanation**: It uses a 6-character random alphanumeric ID (~2.17 billion possibilities), though it doesn't explicitly check for collisions.

### Q221. What happens if `NODE_ENV` is `'production'` and an unhandled error occurs?
- **Answer**: `errorHandler.js` logs the full error and stack via `logger.error()`, but sends `'An unexpected error occurred. Please try again.'` with status `500` to the client.
- **File**: `backend/src/middleware/errorHandler.js` (L4–18)
- **Function**: `errorHandler()`
- **Code**: `const responseMessage = statusCode === 500 && process.env.NODE_ENV === 'production' ? 'An unexpected error occurred. Please try again.' : message;`
- **Simple explanation**: Full stack traces are logged server-side while production users only see a generic safe error message.

### Q222. Why does `server.js` use `fileURLToPath(import.meta.url)`?
- **Answer**: Because `package.json` uses `"type": "module"` (ESM), `__dirname` and `__filename` are not defined globally in Node.js, so `server.js` derives them from `import.meta.url`.
- **File**: `backend/src/server.js` (L6, L12–13)
- **Function**: ESM path resolution
- **Code**: `const __filename = fileURLToPath(import.meta.url); const __dirname = path.dirname(__filename);`
- **Simple explanation**: ES modules in Node.js don't have `__dirname`, so `server.js` reconstructs it from `import.meta.url` to locate `frontend/dist`.

### Q223. What external CDNs does `frontend/index.html` depend on?
- **Answer**: Three external CDNs: Google Fonts (`Inter` and `Outfit`), FontAwesome `6.4.0` (`cdnjs.cloudflare.com`), and Leaflet `1.9.4` CSS & JS (`unpkg.com` with SRI `integrity` hashes).
- **File**: `frontend/index.html` (L9–17, L414)
- **Function**: External asset links
- **Code**: `<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" ...></script>`
- **Simple explanation**: The UI loads Leaflet, FontAwesome icons, and Google Fonts from public CDNs at page load.

### Q224. How does `LocationService.getCurrentLocation()` wrap the callback-based Geolocation API?
- **Answer**: It returns a `new Promise((resolve, reject) => ...)` around `navigator.geolocation.getCurrentPosition`, resolving with `[pos.coords.latitude, pos.coords.longitude]` so `main.js` can use `.then()/.catch()`.
- **File**: `frontend/src/services/LocationService.js` (L4–19)
- **Function**: `LocationService.getCurrentLocation()`
- **Code**: `navigator.geolocation.getCurrentPosition((pos) => resolve([pos.coords.latitude, pos.coords.longitude]), (err) => reject(err));`
- **Simple explanation**: It wraps the browser's callback-based geolocation API in a clean Promise returning `[lat, lng]`.

### Q225. Why is `DEFAULT_CENTER` defined in `frontend/src/config/constants.js` AND `MapState.currentLocation` in `State.js`?
- **Answer**: `DEFAULT_CENTER` (`[16.5062, 80.6480]`) is the immutable config constant used by `MapManager.init()` and `recenter()`, while `MapState.currentLocation` is the mutable runtime state initialized to the same Vijayawada coordinates.
- **File**: `frontend/src/config/constants.js` (L1), `frontend/src/state/State.js` (L15)
- **Function**: Config vs State
- **Code**: `export const DEFAULT_CENTER = [16.5062, 80.6480];`
- **Simple explanation**: `constants.js` holds the immutable default map center, while `State.js` holds the runtime location state.

### Q226. How does `ChatWidget.js` animate transitions between the 3 FAQ levels?
- **Answer**: `animateNavArea()` removes `.sp-nav-slide-in`, forces a browser reflow via `void navAreaEl.offsetWidth`, and re-adds `.sp-nav-slide-in`.
- **File**: `frontend/src/chat/ChatWidget.js` (L354–360)
- **Function**: `animateNavArea()`
- **Code**: `navAreaEl.classList.remove('sp-nav-slide-in'); void navAreaEl.offsetWidth; navAreaEl.classList.add('sp-nav-slide-in');`
- **Simple explanation**: Reading `offsetWidth` forces a reflow so the CSS slide-in animation replays cleanly on every menu transition.

### Q227. How does `ChatWidget.js` preserve conversation history while navigating back and forth?
- **Answer**: `chatHistory` is a module-level array (`{ type: 'q'|'a', text }`) appended in `showAnswer()` and rendered into `#sp-chat-messages` above `#sp-nav-area`, so going back to menus keeps previous Q&A bubbles visible.
- **File**: `frontend/src/chat/ChatWidget.js` (L21, L201–203, L309–334)
- **Function**: `addHistoryBubble()`, `renderHistory()`
- **Code**: `chatHistory.push({ type, text });`
- **Simple explanation**: All viewed questions and answers are stored in `chatHistory` so the scrollable transcript stays visible as you browse other topics.

### Q228. What happens if `JSON.parse()` fails on corrupted `localStorage` data?
- **Answer**: Both `SOSController.initContacts()` and `main.js` `checkActiveJourneyToResume()` wrap `JSON.parse()` in `try/catch`, resetting the corrupted key to defaults or removing it so the app never fails to boot.
- **File**: `frontend/src/sos/SOSController.js` (L10–36), `frontend/src/main.js` (L668–716)
- **Function**: `initContacts()`, `checkActiveJourneyToResume()`
- **Code**: `catch (e) { localStorage.setItem('safepath_contacts', JSON.stringify(DEFAULT_CONTACTS)); }`
- **Simple explanation**: Corrupt `localStorage` JSON is caught and automatically reset so it can't break app startup.

### Q229. Why does `main.js` disable `#btn-find-routes` and `#btn-clear-routes` in Spectator Mode?
- **Answer**: When `?tripId=...` is present, `checkUrlParameters()` disables those buttons and sets `.search-section` `pointerEvents = 'none'` so a spectator watching a shared trip cannot accidentally overwrite the shared route.
- **File**: `frontend/src/main.js` (L646–652)
- **Function**: `checkUrlParameters()`
- **Code**: `if (btnFindRoutes) btnFindRoutes.disabled = true; searchSection.style.pointerEvents = 'none';`
- **Simple explanation**: Spectator Mode locks route editing controls so the viewer stays focused on the shared trip.

### Q230. How is the backend started in development vs production?
- **Answer**: Both `npm start` and `npm run dev` in `backend/package.json` execute `node src/server.js`, controlled by `NODE_ENV` and `PORT` in `.env`.
- **File**: `backend/package.json` (L7–10), `backend/src/config/config.js` (L5–6)
- **Function**: npm scripts
- **Code**: `"start": "node src/server.js", "dev": "node src/server.js"`
- **Simple explanation**: `node src/server.js` runs the server in both modes, with `.env` controlling port and `NODE_ENV`.

---

## Section 6: Practical, Debugging & Scenario Questions (Q231–Q260)

### Q231. If every route you calculate is a straight line between start and destination, what is the immediate root cause?
- **Answer**: `config.osrmBaseUrl` / `.env` `OSRM_BASE_URL` is set to `https://router.projectosrm.org` (missing the hyphen in `project-osrm.org`), causing `fetch(url)` to fail and trigger `getFallbackRoutes()` where `Fastest Route` is `[source, dest]`.
- **File**: `backend/src/config/config.js` (L8), `backend/.env` (L5), `backend/src/services/routingService.js` (L81–87, L190)
- **Function**: `calculateRoutes()`, `getFallbackRoutes()`
- **Code**: `OSRM_BASE_URL=https://router.projectosrm.org`
- **Simple explanation**: The missing hyphen in `projectosrm.org` causes every OSRM call to fail and fall back to straight-line routes.

### Q232. After fixing the OSRM URL, why might you still see only 2 routes instead of 3, with the 2nd route cutting through houses?
- **Answer**: OSRM's public server often returns only 1 route with `alternatives=true`. When `processedRoutes.length === 1`, `createSimulatedAlternative()` generates a 2nd route by shifting points with a sine wave (`±0.0022°`), cutting through houses.
- **File**: `backend/src/services/routingService.js` (L72–75, L90–102)
- **Function**: `calculateRoutes()`, `createSimulatedAlternative()`
- **Code**: `if (processedRoutes.length === 1) { processedRoutes.push(createSimulatedAlternative(...)); }`
- **Simple explanation**: When OSRM returns a single route, `createSimulatedAlternative` adds one curved fake route (total 2) that ignores buildings.

### Q233. A user reports "Search unavailable. Try again." when typing an address. What are the 3 most likely causes?
- **Answer**: (1) Backend server isn't running or Vite proxy isn't forwarding `/api/v1`; (2) Nominatim returned HTTP `429` (rate limit exceeded >1 req/s); (3) Nominatim timed out after `10000ms` (`504`) or there is no internet access (`503`).
- **File**: `frontend/src/main.js` (L419–423), `backend/src/services/geocodeService.js` (L61–110)
- **Function**: `fetchGeocoding()`, `searchAddress()`
- **Code**: `el.innerHTML = \`<div class="suggestion-item suggestion-empty">...Search unavailable. Try again.</div>\`;`
- **Simple explanation**: Either the Express backend is down, Nominatim rate-limited us (429), or the 10-second Nominatim request timed out.

### Q234. A user opens a shared link `/spectator?tripId=TRK-XYZ123` and sees "Error fetching shared journey. Loading demo...". Why?
- **Answer**: Either the `tripId` is invalid, or the backend server restarted since the link was created, wiping the in-memory `activeTrips` `Map` so `GET /api/v1/journeys/:id` returned `404`.
- **File**: `frontend/src/main.js` (L656–659), `backend/src/services/sharingService.js` (L4, L22–25)
- **Function**: `checkUrlParameters()`, `getSharedJourney()`
- **Code**: `ToastComponent.show('Error fetching shared journey. Loading demo...');`
- **Simple explanation**: The backend restarted or the trip ID doesn't exist in the in-memory `activeTrips` Map, causing a 404.

### Q235. Why doesn't clicking "Mute Siren" stop the SOS active screen or clear the SOS log?
- **Answer**: `toggleSirenMute()` only stops the Web Audio oscillator (`stopEmergencySiren()`); it intentionally leaves `#sos-active-overlay` open and keeps `safepath_sos_logs` intact until `#btn-stop-sos` is clicked.
- **File**: `frontend/src/sos/SOSController.js` (L136–144), `frontend/src/main.js` (L271–283)
- **Function**: `toggleSirenMute()`, `stopSOSMode()`
- **Code**: `if (SOSState.isSirenMuted) { this.stopEmergencySiren(); }`
- **Simple explanation**: Muting only silences the speaker so the user can hide or stay quiet while keeping the SOS screen active.

### Q236. Why might the SOS siren fail to play in some browsers if triggered programmatically without a user gesture?
- **Answer**: Browsers block `AudioContext` autoplay until a user gesture occurs. `startEmergencySiren()` handles this by calling `SOSState.audioCtx.resume()` if `state === 'suspended'`, and SOS is always triggered by a user click.
- **File**: `frontend/src/sos/SOSController.js` (L90–92)
- **Function**: `SOSController.startEmergencySiren()`
- **Code**: `if (SOSState.audioCtx.state === 'suspended') { SOSState.audioCtx.resume(); }`
- **Simple explanation**: Calling `audioCtx.resume()` on the click-triggered SOS ensures browser autoplay policies don't silence the siren.

### Q237. If you add a new contact with phone `"0987654321"` or `"+919876543210"`, why does the form reject it?
- **Answer**: Both `index.html` (`pattern="[6-9][0-9]{9}"`) and `main.js` (`/^[6-9]\d{9}$/`) strictly require a 10-digit Indian mobile number starting with `6`, `7`, `8`, or `9`, with no leading `0` or `+91`.
- **File**: `frontend/index.html` (L299), `frontend/src/main.js` (L294–302)
- **Function**: `addContactForm` submit listener
- **Code**: `const indianPhonePattern = /^[6-9]\d{9}$/;`
- **Simple explanation**: The validator strictly enforces 10 digits starting with 6–9, so prefixes like `0` or `+91` are rejected.

### Q238. What happens if two users on different devices open the same SafePath server—do they share contacts or SOS logs?
- **Answer**: No. Contacts (`safepath_contacts`) and SOS logs (`safepath_sos_logs`) are stored in each browser's `localStorage`, never on the backend.
- **File**: `frontend/src/sos/SOSController.js` (L41, L147)
- **Function**: `getContacts()`, `getSOSLogs()`
- **Code**: `localStorage.getItem('safepath_contacts')`
- **Simple explanation**: Because contacts and logs live in `localStorage`, every browser/device has its own isolated list.

### Q239. How would you debug why a route in Hyderabad or Mumbai shows synthetic "Municipal High-Mast Light #1" markers?
- **Answer**: `getClosestAPCity()` only has 7 Andhra Pradesh cities in `AP_CITIES_DATA`; any start coordinate with `minDistanceSq >= 0.08` from those 7 cities falls through to the dynamic fixture generator in `getSafetyDataForRoute()`.
- **File**: `backend/src/services/safetyService.js` (L209–230, L257)
- **Function**: `getClosestAPCity()`, `getSafetyDataForRoute()`
- **Code**: ``name: `Municipal High-Mast Light #${count}` ``
- **Simple explanation**: Cities outside the 7 hardcoded AP cities automatically fall back to dynamically generated placeholder markers.

### Q240. What happens if `Calculate Safe Routes` is clicked twice rapidly?
- **Answer**: `calculateAndDisplayRoutes()` immediately sets `btnFindRoutes.disabled = true` and shows a spinner, re-enabling it in the `finally` block, preventing duplicate concurrent requests.
- **File**: `frontend/src/main.js` (L516–539)
- **Function**: `calculateAndDisplayRoutes()`
- **Code**: `btnFindRoutes.disabled = true; ... finally { btnFindRoutes.disabled = false; }`
- **Simple explanation**: Disabling the button during `await` prevents double-clicking from firing duplicate API calls.

### Q241. Why did `Calculate Safe Routes` return instantly with the exact same route after changing a safety weight in code?
- **Answer**: `routingService.js` caches calculated routes in `cacheService` for 5 minutes (`300000 ms`) keyed only by coordinates, so code edits require restarting the Node server (or waiting 5 minutes) to clear the in-memory `Map`.
- **File**: `backend/src/services/routingService.js` (L6, L28–33)
- **Function**: `calculateRoutes()`
- **Code**: `const cachedData = cacheService.get(cacheKey); if (cachedData) return cachedData;`
- **Simple explanation**: The 5-minute server-side route cache serves the old scored object until the cache expires or Node restarts.

### Q242. If you want to test `getFallbackRoutes()` intentionally without breaking `.env`, how can you trigger it?
- **Answer**: Set `OSRM_BASE_URL=http://localhost:9999` (an unreachable port) in `backend/.env` and restart Node; `fetch()` will immediately fail and run `getFallbackRoutes()`.
- **File**: `backend/src/config/config.js` (L8), `backend/src/services/routingService.js` (L81–87)
- **Function**: `calculateRoutes()`
- **Code**: `catch (error) { const fallback = getFallbackRoutes(sourceCoords, destCoords); ... }`
- **Simple explanation**: Pointing `OSRM_BASE_URL` to a dead local port forces `calculateRoutes` into its `catch` fallback block.

### Q243. Why does a user's browser show `Journey state restored from browser history` after refreshing mid-trip?
- **Answer**: `JourneyController.start()` writes `safepath_active_journey` to `localStorage` on every step, and `checkActiveJourneyToResume()` detects it on `DOMContentLoaded` and resumes playback.
- **File**: `frontend/src/tracking/JourneyController.js` (L77–81, L105–110), `frontend/src/main.js` (L664–716)
- **Function**: `JourneyController.start()`, `checkActiveJourneyToResume()`
- **Code**: `localStorage.setItem('safepath_active_journey', JSON.stringify({ route, safetyData, currentCoordsIndex }));`
- **Simple explanation**: Saving the route and step index in `localStorage` lets the tracker automatically resume after an accidental refresh.

### Q244. What happens if `RouteState.routes` has a route with `safetyScore = 48`—why is the bar yellow while the text says low?
- **Answer**: `displaySafetyBreakdown()` sets the text label using `score > 50` (so `48` gets the `<= 50` low label), while `getScoreColor(48)` checks `score > 45` and returns `var(--color-caution)` (yellow/amber).
- **File**: `frontend/src/main.js` (L581, L595–599)
- **Function**: `displaySafetyBreakdown()`, `getScoreColor()`
- **Code**: `if (score > 45) return 'var(--color-caution)';`
- **Simple explanation**: The text threshold is 50 while the color threshold is 45, creating a 46–50 overlap zone.

### Q245. Why would `toggle-lighting` in Settings also hide bus stop markers on the map?
- **Answer**: In `LayerManager.populateSafetyLayers()`, transit markers are added to `MapState.lightingLayer` instead of a separate layer, so toggling `lighting` hides both streetlights and bus stops.
- **File**: `frontend/src/map/LayerManager.js` (L68–70)
- **Function**: `LayerManager.populateSafetyLayers()`
- **Code**: `.addTo(MapState.lightingLayer); // Bundled under lighting layer`
- **Simple explanation**: Transit hubs share `lightingLayer` because there is no separate transit toggle in Settings.

### Q246. How would you lock down CORS before deploying SafePath to production?
- **Answer**: Set `CORS_ORIGIN=https://your-safepath-domain.com` in `.env` (instead of `*`) so `cors()` in `server.js` only allows requests from your own frontend origin.
- **File**: `backend/src/server.js` (L18–22), `backend/.env` (L4)
- **Function**: `cors()` middleware
- **Code**: `origin: process.env.CORS_ORIGIN || '*'`
- **Simple explanation**: Replacing `CORS_ORIGIN=*` with the production domain in `.env` blocks unauthorized third-party sites from calling our API.

### Q247. How would you fix the cross-buildings routing issue permanently?
- **Answer**: (1) Fix `OSRM_BASE_URL` to `https://router.project-osrm.org`; (2) remove `createSimulatedAlternative()`'s sine-wave vertex offset and `getFallbackRoutes()`'s straight-line paths; (3) compute real alternatives via OSRM `alternatives=3` or a custom waypoint/routing engine (GraphHopper/Valhalla) that snaps to real OSM roads.
- **File**: `backend/src/config/config.js` (L8), `backend/src/services/routingService.js` (L72–121, L180–296)
- **Function**: `calculateRoutes()`, `createSimulatedAlternative()`, `getFallbackRoutes()`
- **Code**: `osrmBaseUrl: 'https://router.project-osrm.org'`
- **Simple explanation**: Fixing the OSRM URL and removing mathematical coordinate-shifting ensures every polyline stays on real OpenStreetMap roads.

### Q248. How would you upgrade Live Journey Sharing from a local simulation to real-time tracking?
- **Answer**: Store trips in Redis/PostgreSQL instead of an in-memory `Map`, emit `navigator.geolocation.watchPosition()` updates from the sharer via WebSockets (`ws`/`socket.io`) or `POST /api/v1/journeys/:id/location`, and have the spectator subscribe to those updates.
- **File**: `backend/src/services/sharingService.js`, `frontend/src/tracking/JourneyController.js`
- **Function**: `registerSharedJourney()`, `JourneyController.start()`
- **Code**: `const activeTrips = new Map();`
- **Simple explanation**: Replacing the in-memory `Map` and 25-step client timer with WebSockets + `watchPosition()` enables true live GPS sharing across devices.

### Q249. How would you make Emergency SOS send real SMS alerts?
- **Answer**: Add a `POST /api/v1/sos` endpoint on the backend integrated with an SMS gateway like Twilio or MSG91, and call it inside `triggerActiveSOS()` with `currentLoc` and `contacts` from `SOSController.getContacts()`.
- **File**: `frontend/src/main.js` (L851–882), `backend/src/routes/api.js`
- **Function**: `triggerActiveSOS()`
- **Code**: `li.innerHTML = \`Alert SMS dispatched to \${c.name}\`;`
- **Simple explanation**: Adding a backend `/api/v1/sos` route wired to Twilio or MSG91 turns the simulated SMS list into real emergency text messages.

### Q250. Why might `reverseGeocode()` show raw coordinates like `"16.50620, 80.64800"` instead of a street name?
- **Answer**: `geocodeService.reverseGeocode()` intentionally returns `${latitude.toFixed(5)}, ${longitude.toFixed(5)}` as a graceful fallback whenever Nominatim returns `404`, times out after 10s, or encounters a network error.
- **File**: `backend/src/services/geocodeService.js` (L172–175, L202–212)
- **Function**: `reverseGeocode(lat, lon)`
- **Code**: `return { display_name: \`\${latitude.toFixed(5)}, \${longitude.toFixed(5)}\`, address: {} };`
- **Simple explanation**: If Nominatim can't name a spot or times out, the backend falls back to formatted coordinates so the UI never crashes.

### Q251. If `frontend/dist` is outdated after editing `frontend/src/main.js`, why might `localhost:5000` still show old behavior?
- **Answer**: `server.js` L30 checks `fs.existsSync(distPath) ? distPath : devPath`. If an old `frontend/dist` folder exists, Express serves the stale build instead of `frontend/src/` until you run `npm run build` in `frontend/`.
- **File**: `backend/src/server.js` (L28–31)
- **Function**: Static path resolution
- **Code**: `const staticPath = fs.existsSync(distPath) ? distPath : devPath;`
- **Simple explanation**: Express prioritizes `frontend/dist` over `frontend/`, so you must rebuild `dist` (or delete it) to see source edits on port 5000.

### Q252. Why does `ChatWidget.js` use `novalidate` on `#sp-support-form`?
- **Answer**: Putting `novalidate` on `<form id="sp-support-form">` disables native browser tooltip bubbles so `ChatController.submitSupportRequest()` can display uniform custom error messages inside `#sp-form-error`.
- **File**: `frontend/src/chat/ChatWidget.js` (L243, L295–298)
- **Function**: `goToSupport()`, `onSupportSubmit()`
- **Code**: `<form id="sp-support-form" class="sp-support-form" novalidate>`
- **Simple explanation**: `novalidate` lets the widget handle validation in JavaScript and show styled errors inside the chat window.

### Q253. What happens if `POST /api/v1/journeys/share` receives a payload larger than 512 KB?
- **Answer**: `express.json({ limit: '512kb' })` rejects the request with a `413 Payload Too Large` error handled by `errorHandler.js`.
- **File**: `backend/src/server.js` (L23)
- **Function**: `express.json()` middleware
- **Code**: `app.use(express.json({ limit: '512kb' }));`
- **Simple explanation**: Express blocks JSON payloads over 512 KB to protect server memory from oversized requests.

### Q254. Why does `JourneyController.start()` call `this.stop()` at the very beginning?
- **Answer**: Line 53–55 checks `if (JourneyState.trackingInterval) this.stop();` so starting a new journey cleanly cancels any existing simulation interval and removes the old walker marker first.
- **File**: `frontend/src/tracking/JourneyController.js` (L53–55)
- **Function**: `JourneyController.start()`
- **Code**: `if (JourneyState.trackingInterval) { this.stop(); }`
- **Simple explanation**: Calling `stop()` first prevents two overlapping tracking timers or duplicate walker markers from running at once.

### Q255. How does `SOSController.startCountdown()` handle `timeLeft <= 0`?
- **Answer**: On each 1-second tick it decrements `timeLeft`, calls `onTick(timeLeft)`, and when `timeLeft <= 0` it clears `SOSState.countdownInterval` and invokes `onComplete()` (`triggerActiveSOS`) without playing another beep.
- **File**: `frontend/src/sos/SOSController.js` (L63–73)
- **Function**: `SOSController.startCountdown()`
- **Code**: `if (timeLeft <= 0) { clearInterval(SOSState.countdownInterval); onComplete(); }`
- **Simple explanation**: When the countdown reaches zero, it stops the tick timer and hands off immediately to `triggerActiveSOS`.

### Q256. What happens if the user clicks `Cancel Alert` (`#btn-cancel-sos`) at 1 second remaining?
- **Answer**: `deactivateSOSCountdown()` calls `SOSController.cancelCountdown()` (clearing `SOSState.countdownInterval`), removes `.show` from `#sos-overlay`, and shows `'SOS alert cancelled.'`—no siren or log is triggered.
- **File**: `frontend/src/main.js` (L845–849), `frontend/src/sos/SOSController.js` (L76–81)
- **Function**: `deactivateSOSCountdown()`, `SOSController.cancelCountdown()`
- **Code**: `clearInterval(SOSState.countdownInterval); SOSState.countdownInterval = null;`
- **Simple explanation**: Clicking Cancel clears the interval immediately before `triggerActiveSOS` can run, aborting the alert cleanly.

### Q257. Why does `checkUrlParameters()` fetch `/api/v1/safety/zones` after loading the shared journey?
- **Answer**: `activeTrips` in `sharingService.js` stores only `{ id, routeId, routes, createdAt }`, not `safetyData`, so the spectator must call `RoutingService.getSafetyZones(targetRoute.coordinates)` to populate map markers.
- **File**: `backend/src/services/sharingService.js` (L12–17), `frontend/src/main.js` (L640–643)
- **Function**: `registerSharedJourney()`, `checkUrlParameters()`
- **Code**: `RoutingService.getSafetyZones(targetRoute.coordinates).then(safetyData => ...)`
- **Simple explanation**: Shared journey records only store the routes, so the spectator fetches safety markers separately for the shared route.

### Q258. What happens if `Google Maps style` tiles are blocked or offline?
- **Answer**: Leaflet's `tileLayer` fires tile load errors silently in the browser console without crashing the app, and the user can toggle `#toggle-google-tiles` off to return to OpenStreetMap tiles.
- **File**: `frontend/src/map/MapManager.js` (L47–58)
- **Function**: `MapManager.setTileStyle()`
- **Code**: `MapState.tileLayer.setUrl('https://tile.openstreetmap.org/{z}/{x}/{y}.png');`
- **Simple explanation**: Switching the toggle back restores OpenStreetMap tiles without affecting any routes or markers.

### Q259. How would you verify all 8 backend endpoints quickly after starting the server?
- **Answer**: Test `GET /api/v1/health`, `GET /api/v1/geocode/search?q=Vijayawada`, `GET /api/v1/geocode/reverse?lat=16.5062&lon=80.6480`, `POST /api/v1/routes`, `POST /api/v1/safety/zones`, `POST /api/v1/journeys/share`, `GET /api/v1/journeys/:id`, and `POST /api/v1/support` using `curl` or PowerShell `Invoke-RestMethod` on `http://localhost:5000`.
- **File**: `backend/src/routes/api.js` (L11–53)
- **Function**: All API routes
- **Code**: `app.use('/api/v1', apiRouter);`
- **Simple explanation**: Every backend feature can be smoke-tested in seconds with `Invoke-RestMethod` or `curl` against `localhost:5000/api/v1/*`.

### Q260. If a project head asks: "Is SafePath production-ready right now?", what is the honest technical answer?
- **Answer**: SafePath is a well-structured **proof-of-concept / demonstration prototype**, not yet production-ready: (1) safety data is static/simulated for 7 AP cities, (2) `OSRM_BASE_URL` has a typo causing straight-line fallbacks and `createSimulatedAlternative` cuts across buildings, (3) SOS SMS is simulated in the DOM, (4) journey sharing is an in-memory `Map` + local 25-step simulation, and (5) CORS is `*` without rate limiting.
- **File**: `backend/src/config/config.js`, `backend/src/services/routingService.js`, `backend/src/services/safetyService.js`, `backend/src/services/sharingService.js`, `frontend/src/main.js`
- **Function**: System-wide summary
- **Code**: See `11_Technical_Audit_And_Improvements.md`
- **Simple explanation**: SafePath is a strong modular prototype demonstrating safety-aware routing and SOS UX, needing real data feeds, OSRM URL/alternative fixes, persistent storage, and an SMS gateway for production.

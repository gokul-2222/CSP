/**
 * faqData.js — SafePath FAQ Knowledge Base
 *
 * Structure:
 *   categories[]
 *     .id          — unique key
 *     .title       — Level 1 label
 *     .icon        — FontAwesome icon class
 *     .questions[] — Level 2 items
 *       .id        — unique key
 *       .q         — Subquestion text
 *       .a         — Full answer (supports \n for line breaks, • for bullets)
 */

export const FAQ_CATEGORIES = [
    {
        id: 'how-safepath-works',
        title: 'How does SafePath work?',
        icon: 'fa-shield-halved',
        questions: [
            {
                id: 'what-is-safepath',
                q: 'What is SafePath?',
                a: `SafePath is a personal safety navigation platform designed for pedestrians, students, and night commuters.\n\nUnlike conventional navigation apps that prioritize speed, SafePath evaluates routes based on safety factors — helping you choose paths that are better lit, less risky, and closer to police stations.\n\nIt also provides emergency SOS, live journey sharing, and multilingual support.`
            },
            {
                id: 'different-from-google-maps',
                q: 'What makes SafePath different from Google Maps?',
                a: `Google Maps and similar apps optimize for the fastest or shortest route. SafePath optimizes for the safest route.\n\nKey differences:\n• Safety Score (0–100) assigned to each route\n• Visual heatmap showing high-risk and well-lit areas\n• Police station proximity markers\n• Emergency SOS with 5-second countdown and siren\n• Live journey sharing with safety contacts\n• No commercial route bias — purely safety-focused`
            },
            {
                id: 'features',
                q: 'What features does SafePath provide?',
                a: `SafePath provides the following features:\n\n• Safety-aware route planning with multiple alternatives\n• Safety score breakdown (lighting, police, crowd, transit, traffic)\n• Interactive safety heatmap on the map\n• Emergency SOS with countdown and audible siren\n• Live journey sharing with a shareable link\n• Emergency contact management\n• Real-time GPS location tracking\n• Multilingual interface (English, Hindi, Telugu)\n• Incident history log`
            },
            {
                id: 'who-can-use',
                q: 'Who can use SafePath?',
                a: `SafePath is designed for anyone who values personal safety while travelling:\n\n• Students walking to/from campus at night\n• Working professionals commuting in unfamiliar areas\n• Women travelling alone\n• Elderly individuals who prefer well-lit routes\n• Anyone in a new city who needs safety-aware directions\n\nThe app works on any modern browser — no installation required.`
            },
            {
                id: 'languages-supported',
                q: 'Which languages are supported?',
                a: `SafePath currently supports three languages:\n\n• English (default)\n• Hindi (हिन्दी)\n• Telugu (తెలుగు)\n\nYou can switch the language at any time using the language selector in the top-left corner of the sidebar. The entire interface updates immediately upon selection.`
            }
        ]
    },
    {
        id: 'safety-scores',
        title: 'How do Safety Scores work?',
        icon: 'fa-chart-bar',
        questions: [
            {
                id: 'factors-safety',
                q: 'What factors affect safety scores?',
                a: `Each route receives a Safety Score from 0 to 100 based on five factors:\n\n• Street Lighting — How well-lit the path is at night\n• Police Presence — Proximity to police stations or patrol zones\n• Crowd Density — Whether the area has adequate public activity\n• Public Transit Access — Availability of bus stops or transit corridors\n• Traffic Conditions — Vehicle density and pedestrian exposure\n\nThe higher the score, the safer the route is estimated to be.`
            },
            {
                id: 'street-lighting',
                q: 'How is street lighting evaluated?',
                a: `Street lighting is one of the most important safety indicators. Routes passing through well-lit roads, commercial areas, and public spaces receive higher lighting scores.\n\nAreas with poor lighting — such as narrow lanes, isolated paths, or unlit roads — receive lower scores and are flagged on the safety heatmap.\n\nNote: Lighting data is simulated/estimated and not sourced from live government infrastructure data.`
            },
            {
                id: 'police-proximity',
                q: 'How are nearby police stations considered?',
                a: `Routes that pass within range of known police stations or patrol areas receive a higher Police Presence score.\n\nPolice station markers are visible on the map as blue shield icons. You can toggle their visibility in the Settings tab under Map Customization.\n\nImportant: Police presence data shown in SafePath is simulated for demonstration. It does not reflect live patrol data or actual station availability.`
            },
            {
                id: 'danger-zones',
                q: 'What do danger zones mean?',
                a: `Danger zones (shown as red overlays on the map) represent areas with historically higher risk levels based on simulated incident data.\n\nThese zones factor into the overall safety score of routes passing through them. Routes avoiding danger zones receive higher scores and are ranked as safer alternatives.\n\nDanger zones can be toggled on or off using the safety heatmap toggle in Settings.`
            },
            {
                id: 'low-safety-score',
                q: 'Can a route have a low safety score?',
                a: `Yes. If the only available path passes through poorly lit areas, areas far from police presence, or known high-risk zones, the safety score will be lower.\n\nSafeRoute always shows you the score so you can make an informed decision. We never guarantee that any route is completely safe — these scores are estimates based on available simulated data.\n\nIf all alternatives score low, consider using the SOS feature or contacting someone before you travel.`
            }
        ]
    },
    {
        id: 'navigation',
        title: 'How does Navigation work?',
        icon: 'fa-route',
        questions: [
            {
                id: 'enter-start',
                q: 'How do I enter my starting location?',
                a: `You can set your starting point in two ways:\n\n1. Type an address in the "Starting Point" input field. Suggestions will appear as you type — click one to select it.\n\n2. Click the crosshair (📍) button next to the input to automatically use your current GPS location.\n\n3. Click anywhere on the map — the nearest address will be reverse-geocoded and filled into the starting point field.`
            },
            {
                id: 'select-destination',
                q: 'How do I select my destination?',
                a: `You can set your destination in two ways:\n\n1. Type an address in the "Destination" input field and select from the suggestions.\n\n2. Click the map pin (📌) button next to the destination field, then click anywhere on the map to drop a pin.\n\n3. Click directly on the map — if no source is set yet, the click sets the source; the second click sets the destination.\n\nYou can also drag the destination marker on the map to adjust it after placement.`
            },
            {
                id: 'compare-routes',
                q: 'How can I compare alternative routes?',
                a: `After clicking "Calculate Safe Routes", SafePath displays up to three route alternatives:\n\n• Each route is shown as a colored polyline on the map\n• Route cards appear in the sidebar with distance, time, and safety score\n• Click any route card to highlight it on the map\n• The Safety Score Breakdown panel shows detailed factors for the selected route\n\nCompare the scores and choose the route that best balances safety and convenience.`
            },
            {
                id: 'route-types',
                q: 'What are Safest, Balanced and Fast routes?',
                a: `SafePath calculates three types of routes:\n\n• Safest Route — Maximizes safety score. May be longer but avoids high-risk areas, stays near police stations, and follows well-lit corridors.\n\n• Balanced Route — A middle ground between safety and travel time. Avoids most risk zones without adding excessive distance.\n\n• Fast Route — Prioritizes shorter distance or time. Safety score may be lower. Recommended only when time is critical and risk is acceptable.`
            },
            {
                id: 'gps-location',
                q: 'Can I use my current GPS location?',
                a: `Yes. Click the crosshair icon (📍) next to the Starting Point field. Your browser will request location access — click Allow.\n\nSafeRoute will then:\n• Place a marker at your current GPS coordinates\n• Reverse-geocode the location to show your address\n• Use it as the starting point for route calculation\n\nIf your browser denies location access, you can manually type your address instead.`
            }
        ]
    },
    {
        id: 'emergency-sos',
        title: 'How does Emergency SOS work?',
        icon: 'fa-triangle-exclamation',
        questions: [
            {
                id: 'activate-sos',
                q: 'How do I activate SOS?',
                a: `You can activate SOS in two ways:\n\n1. Go to the SOS Center tab in the sidebar and press and hold the large red SOS button for 2–3 seconds.\n\n2. Click the orange warning icon (⚠️) floating button on the map for a quick SOS shortcut.\n\nBoth methods launch the 5-second countdown overlay. You can cancel during this window if the trigger was accidental.`
            },
            {
                id: 'countdown',
                q: 'What happens during the 5-second countdown?',
                a: `When SOS is triggered, a full-screen countdown overlay appears:\n\n• A timer counts down from 5 to 0\n• A "Cancel Alert" button is visible — click it to abort\n• If you do not cancel, SOS activates when the timer reaches 0\n\nAfter activation:\n• An audible emergency siren begins playing\n• Your current GPS coordinates are displayed\n• Emergency contacts are notified (simulated in demo mode)\n• A live SOS status screen appears`
            },
            {
                id: 'sos-contacts',
                q: 'Does SOS notify emergency contacts?',
                a: `Yes. When SOS is fully activated, SafePath attempts to notify all saved emergency contacts.\n\nContacts are managed in the Settings tab. Each contact requires a name and a valid 10-digit Indian mobile number.\n\nIn the current version, notifications are simulated — they appear in the SOS active screen as "Notifying via SMS". Full SMS dispatch requires a backend messaging integration (not yet connected to a live SMS gateway in this demo).`
            },
            {
                id: 'siren',
                q: 'What does the emergency siren do?',
                a: `When SOS is activated, an emergency siren sound plays through your device's speakers.\n\nThe siren is designed to:\n• Alert people nearby that you need help\n• Deter potential threats\n• Signal your location audibly in crowded areas\n\nYou can mute the siren at any time using the "Mute Siren" button on the SOS active screen. This does not deactivate the SOS — your contacts are still being notified.`
            },
            {
                id: 'incidents-recorded',
                q: 'Are incidents recorded?',
                a: `Yes. Every SOS activation is logged in the Incident History section of the SOS Center tab.\n\nEach log entry includes:\n• Date and time of the SOS trigger\n• GPS coordinates at time of activation\n• Status (triggered, cancelled, or resolved)\n\nThis history is stored locally in your browser session. It is not sent to any external server in the current demo version.`
            }
        ]
    },
    {
        id: 'journey-sharing',
        title: 'How does Live Journey Sharing work?',
        icon: 'fa-share-nodes',
        questions: [
            {
                id: 'share-journey',
                q: 'How do I share my journey?',
                a: `To share your live journey:\n\n1. First, calculate a route and click "Start Safest Journey"\n2. Navigate to the Live Track tab in the sidebar\n3. Click the "Share Live Link" button\n4. A unique tracking link is generated\n5. Copy and share this link with family or friends\n\nAnyone with the link can open it in their browser to view your journey status.`
            },
            {
                id: 'family-track',
                q: 'Can family members track my journey?',
                a: `Yes. When you share your journey link, the recipient can open it in any browser — no app or account required.\n\nThe shared view shows:\n• Your journey status (in progress / ended)\n• Route information\n• Safety score of the selected route\n\nNote: Real-time GPS position updates require additional backend infrastructure. In the current demo version, journey status is shared but live position updates are not streamed continuously.`
            },
            {
                id: 'stop-sharing',
                q: 'How do I stop sharing?',
                a: `To stop sharing your live journey:\n\n1. Go to the Live Track tab in the sidebar\n2. Click the "End Journey" button\n3. Your journey status is updated to ended\n4. The shared link will reflect that the journey has concluded\n\nYour location is no longer tracked once the journey is ended.`
            },
            {
                id: 'location-updated',
                q: 'Is my live location updated?',
                a: `In the current demo version, your journey status (active/ended) is shared in real time, but continuous GPS position streaming is not implemented.\n\nThis means the shared link shows your journey is active, but does not update your position on the recipient's screen every few seconds.\n\nFull real-time position sharing would require a WebSocket or server-sent events backend, which is planned for a future version.`
            },
            {
                id: 'journey-ends',
                q: 'What happens when my journey ends?',
                a: `When you click "End Journey":\n\n• Your journey status is marked as completed on the backend\n• The Live Track tab reverts to the inactive state\n• The shared tracking link shows the journey as ended\n• Route highlights on the map are cleared\n• You can start a new journey at any time by calculating a fresh route\n\nAll journey data is stored temporarily in server memory and cleared when the backend server restarts.`
            }
        ]
    }
];

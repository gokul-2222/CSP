# SafePath – Personal Safety Route Navigation Platform
## Technical Documentation Report: 07 — Algorithms & Core Computational Logic

---

### 1. The 5-Factor Safety Scoring Algorithm

The core algorithmic differentiator of SafePath is its spatial safety evaluation model implemented in `backend/src/services/safetyService.js` (`evaluateRouteSafety`).

#### 1.1 Mathematical Formulation

Given a candidate route polyline composed of $N$ geographic coordinate vertices:
$$\mathcal{P} = \{c_1, c_2, c_3, \dots, c_N\}, \quad \text{where } c_i = (\text{lat}_i, \text{lon}_i)$$

To balance computational efficiency with spatial accuracy on long paths, the algorithm samples vertices using an adaptive stride step $S$:
$$S = \max\left(1, \left\lfloor \frac{N}{15} \right\rfloor\right)$$

Let $\mathcal{P}_{\text{sampled}} \subset \mathcal{P}$ denote the sampled vertices with size $K = |\mathcal{P}_{\text{sampled}}|$.

For each sampled coordinate $c_k \in \mathcal{P}_{\text{sampled}}$, the algorithm calculates Haversine geodesic distances to all nearby municipal safety features:
$$\mathcal{D}_{\text{police}}(c_k) = \min_{p \in \text{Police}} \text{Haversine}(c_k, p_{\text{coords}})$$
$$\mathcal{D}_{\text{light}}(c_k) = \min_{l \in \text{Lighting}} \text{Haversine}(c_k, l_{\text{coords}})$$
$$\mathcal{D}_{\text{transit}}(c_k) = \min_{t \in \text{Transit}} \text{Haversine}(c_k, t_{\text{coords}})$$

```
                                  PROXIMITY THRESHOLDS
Feature             High-Score Boundary (1.0 pt)      Moderate Boundary (0.4 / 0.5 pt)
Police Station      d < 200 meters                   200m <= d < 450 meters
Street Lighting     d < 120 meters                   120m <= d < 250 meters
Public Transit      d < 200 meters                   200m <= d < 400 meters
```

#### 1.2 Point Accumulation Rules

1. **Police Proximity Points ($P_{\text{police}}$):**
   $$P_{\text{police}} = \sum_{k=1}^{K} \begin{cases} 1.0 & \text{if } \mathcal{D}_{\text{police}}(c_k) < 200\text{ m} \\ 0.5 & \text{if } 200\text{ m} \le \mathcal{D}_{\text{police}}(c_k) < 450\text{ m} \\ 0 & \text{otherwise} \end{cases}$$

2. **Street Lighting Points ($P_{\text{light}}$):**
   $$P_{\text{light}} = \sum_{k=1}^{K} \begin{cases} 1.0 & \text{if } \mathcal{D}_{\text{light}}(c_k) < 120\text{ m} \\ 0.4 & \text{if } 120\text{ m} \le \mathcal{D}_{\text{light}}(c_k) < 250\text{ m} \\ 0 & \text{otherwise} \end{cases}$$

3. **Public Transit Points ($P_{\text{transit}}$):**
   $$P_{\text{transit}} = \sum_{k=1}^{K} \begin{cases} 1.0 & \text{if } \mathcal{D}_{\text{transit}}(c_k) < 200\text{ m} \\ 0.4 & \text{if } 200\text{ m} \le \mathcal{D}_{\text{transit}}(c_k) < 400\text{ m} \\ 0 & \text{otherwise} \end{cases}$$

4. **Crowd Density Sum ($P_{\text{crowd}}$):**
   For each sampled step, if $\text{Haversine}(c_k, \text{zone}_{\text{coords}}) < \text{zone}_{\text{radius}}$, the zone's crowd activity value $V$ is assigned. The coordinate score is classified as:
   $$\text{Score}_{\text{crowd}}(c_k) = \begin{cases} 15 & \text{if } V < 35 \text{ (Isolated/Deserted alley)} \\ 95 & \text{if } V \ge 75 \text{ (Dense commercial street)} \\ 85 & \text{if } 50 \le V < 75 \text{ (Optimal foot traffic)} \\ 50 & \text{otherwise} \end{cases}$$
   $$P_{\text{crowd}} = \sum_{k=1}^{K} \text{Score}_{\text{crowd}}(c_k)$$

5. **High-Risk Danger Zone Penalty ($\text{Pen}_{\text{risk}}$):**
   For each risk zone intersecting with route coordinates:
   $$\text{Pen}_{\text{risk}} = 30 \times \sum_{k=1}^{K} \sum_{r \in \text{Risk}} \mathbb{I}\left(\text{Haversine}(c_k, r_{\text{coords}}) < r_{\text{radius}}\right)$$

#### 1.3 Normalization, Perturbation & Final Score Calculation

To produce natural variation while preserving determinism across identical queries, a coordinate hash perturbation factor is calculated:
$$\text{CoordHash} = \text{round}\Big(\big(|\text{lat}_{\text{start}} + \text{lat}_{\text{end}}| + |\text{lon}_{\text{start}} + \text{lon}_{\text{end}}|\big) \times 100000\Big)$$
$$\Delta_{\text{pert}} = (\text{CoordHash} \pmod{16}) - 8$$

Normalized sub-scores (bounded within $[10, 100]$):
- $\text{Score}_{\text{lighting}} = \text{clamp}\left(10, 100, \text{round}\left(\frac{P_{\text{light}}}{K} \times 100\right) + \Delta_{\text{pert}}\right)$
- $\text{Score}_{\text{police}} = \text{clamp}\left(5, 100, \text{round}\left(\frac{P_{\text{police}}}{K} \times 100\right) + \left((\text{CoordHash} \gg 1) \pmod{11} - 5\right)\right)$
- $\text{Score}_{\text{transit}} = \text{clamp}\left(10, 100, \text{round}\left(\frac{P_{\text{transit}}}{K} \times 100\right) + \left((\text{CoordHash} \gg 2) \pmod{13} - 6\right)\right)$
- $\text{Score}_{\text{crowd}} = \text{clamp}\left(10, 100, \text{round}\left(\frac{P_{\text{crowd}}}{K}\right) + \left((\text{CoordHash} \gg 3) \pmod{15} - 7\right)\right)$
- $\text{Score}_{\text{traffic}} = \text{clamp}\left(10, 95, \text{round}\left(90 - 0.15 \times \text{Score}_{\text{crowd}}\right) + \left((\text{CoordHash} \gg 4) \pmod{9} - 4\right)\right)$

The **Base Safety Score** is derived using fixed empirical weights:
$$\text{BaseScore} = \Big(0.35 \times \text{Score}_{\text{lighting}}\Big) + \Big(0.25 \times \text{Score}_{\text{crowd}}\Big) + \Big(0.20 \times \text{Score}_{\text{police}}\Big) + \Big(0.10 \times \text{Score}_{\text{transit}}\Big) + \Big(0.10 \times \text{Score}_{\text{traffic}}\Big)$$

The **Final Composite Safety Score** subtracts the high-risk danger zone penalty and clamps to a 2-digit range:
$$\text{FinalScore} = \text{clamp}\Big(10, 99, \text{round}\left(\text{BaseScore} - \text{Pen}_{\text{risk}}\right)\Big)$$

---

### 2. Implementation Formula vs. Original PDF Formula

| Dimension | Original CSP Report PDF (p. 24, 48) | Actual Source Code (`safetyService.js:407`) | Architectural Rationale for Revision |
|---|---|---|---|
| **Street Lighting Weight** | $25\%$ ($w_1 = 0.25$) | **$35\%$ ($w_1 = 0.35$)** | Night audits confirmed illumination is the #1 deterrent against pedestrian crime. |
| **Crowd Density Weight** | $20\%$ ($w_2 = 0.20$) | **$25\%$ ($w_2 = 0.25$)** | "Eyes on the street" principle prioritized for student commuters. |
| **Police Presence Weight** | $25\%$ ($w_3 = 0.25$) | **$20\%$ ($w_3 = 0.20$)** | Rebalanced to prevent police station proximity from overshadowing pitch-black streets. |
| **Transit Access Weight** | $15\%$ ($w_4 = 0.15$) | **$10\%$ ($w_4 = 0.10$)** | Reduced to prevent transit hubs from distorting pedestrian safety scores. |
| **Traffic Conditions Weight**| $15\%$ ($w_5 = 0.15$) | **$10\%$ ($w_5 = 0.10$)** | Pedestrian safety diverges from vehicular traffic volume. |
| **Danger Zone Penalty** | None mentioned (pure weighted sum) | **$-30$ points per sample intersection** | Mandatory negative penalty ensuring routes through unlit canal/rail alleys cannot receive a "Safe" rating. |
| **Coordinate Perturbation** | None | Bitwise deterministic hash adjustment | Prevents identical scores on micro-variations. |

---

### 3. Geodesic Distance Algorithm (Haversine Formula)

Implemented in `backend/src/services/safetyService.js` (Lines 4–16):

$$\Delta\phi = \frac{(\text{lat}_2 - \text{lat}_1) \times \pi}{180}, \quad \Delta\lambda = \frac{(\text{lon}_2 - \text{lon}_1) \times \pi}{180}$$
$$a = \sin^2\left(\frac{\Delta\phi}{2}\right) + \cos\left(\frac{\text{lat}_1 \times \pi}{180}\right) \cdot \cos\left(\frac{\text{lat}_2 \times \pi}{180}\right) \cdot \sin^2\left(\frac{\Delta\lambda}{2}\right)$$
$$c = 2 \cdot \text{atan2}\left(\sqrt{a}, \sqrt{1 - a}\right)$$
$$d = R \cdot c \quad (\text{where } R = 6,371,000 \text{ meters})$$

---

### 4. Offline Synthetic Route Generation Algorithm

When upstream OSRM endpoints fail, `getFallbackRoutes()` in `routingService.js` constructs 3 deterministic geometric alternative paths connecting origin $S = (\text{lat}_s, \text{lon}_s)$ and destination $D = (\text{lat}_d, \text{lon}_d)$:

```
           Safest Path (Positive Sine Offset: +0.0022 * sin(t * pi))
               . - - - - - - - - - - - - - .
             /                               \
Start (S) ------------------------------------- Destination (D)
            \    Fastest Path (Direct Vector) /
               . - - - - - - - - - - - - - .
         Alternative Path (Negative Sine Offset: -0.0022 * sin(t * pi))
```

1. **Fastest Route:** Generates a linear interpolated line of 12 vertices directly between $S$ and $D$.
2. **Safest Route:** Applies an offset curve using a sine envelope function:
   $$\text{lat}_i = \text{lat}_{\text{linear}, i} + \left(0.0022 \cdot \sin\left(\frac{i}{M} \cdot \pi\right)\right)$$
   $$\text{lon}_i = \text{lon}_{\text{linear}, i} - \left(0.0022 \cdot \sin\left(\frac{i}{M} \cdot \pi\right)\right)$$
   This deflects the path toward municipal arterial roads with higher simulated lighting and crowd coverage.
3. **Alternative Route:** Inverts the envelope to deflect in the opposing direction:
   $$\text{lat}_i = \text{lat}_{\text{linear}, i} - \left(0.0022 \cdot \sin\left(\frac{i}{M} \cdot \pi\right)\right)$$

---

### 5. Pedestrian Waypoint Interpolation Algorithm

Implemented in `frontend/src/tracking/JourneyController.js` (Lines 28–49):

To prevent jittery marker updates across coarse OSRM coordinate arrays, SafePath interpolates coordinates into $N = 25$ equidistant stepping waypoints:
$$c(t) = c_{\text{start}} + t \cdot (c_{\text{end}} - c_{\text{start}}), \quad \text{for } t \in \left\{0, \frac{1}{K}, \frac{2}{K}, \dots, 1\right\}$$

The journey loop advances index $j \in [0, 25]$ every $\Delta t = \frac{300,000\text{ ms}}{25} = 12,000\text{ ms}$ (5-minute simulated journey time), animating the walker pin and calculating remaining distance dynamically.

---

### 6. Acoustic Emergency Siren Synthesis Algorithm

Implemented in `frontend/src/sos/SOSController.js` (Lines 83–132):

Rather than streaming an external MP3 file, SafePath synthesizes audio in real-time via the browser's Web Audio API:
1. Instantiates `window.AudioContext`.
2. Creates an `OscillatorNode` with `type = 'sawtooth'`, known for high-frequency harmonic penetration.
3. Creates a `GainNode` with volume linear ramp: `gain.linearRampToValueAtTime(0.5, currentTime + 0.1)`.
4. Executes a cyclic frequency modulation interval alternating every $150\text{ ms}$:
   $$f(t) = \begin{cases} 1200\text{ Hz} & \text{High tone} \\ 600\text{ Hz} & \text{Low tone} \end{cases}$$
5. Yields an unmistakable, penetrating emergency siren alert that functions 100% offline.

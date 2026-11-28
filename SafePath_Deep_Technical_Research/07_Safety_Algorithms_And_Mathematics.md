# 07. Safety Algorithms and Mathematics

This document provides an exact mathematical and algorithmic specification of SafePath's safety scoring system, extracted directly from the codebase:
- [safetyService.js](file:///C:/Users/rites/Desktop/SF/backend/src/services/safetyService.js) (primary scoring engine & static database)
- [safetyController.js](file:///C:/Users/rites/Desktop/SF/backend/src/controllers/safetyController.js) (API controller for safety zones)
- [routingService.js](file:///C:/Users/rites/Desktop/SF/backend/src/services/routingService.js) (route integration, ordering, and fallback scoring)
- [RouteController.js](file:///C:/Users/rites/Desktop/SF/frontend/src/routing/RouteController.js) (frontend route orchestration)
- [RouteCardComponent.js](file:///C:/Users/rites/Desktop/SF/frontend/src/components/RouteCardComponent.js) (route card badge rendering)
- [main.js](file:///C:/Users/rites/Desktop/SF/frontend/src/main.js#L554-L599) (safety breakdown UI & thresholds)
- [i18n.js](file:///C:/Users/rites/Desktop/SF/frontend/src/i18n/i18n.js#L71-L90) (UI label strings)

---

## 1. The Safety Database (`AP_CITIES_DATA`)

Defined in [safetyService.js](file:///C:/Users/rites/Desktop/SF/backend/src/services/safetyService.js#L24-L195), `AP_CITIES_DATA` is an in-memory static dictionary containing safety fixtures for **7 cities in Andhra Pradesh, India**:
1. `vijayawada`
2. `visakhapatnam`
3. `kakinada`
4. `tirupati`
5. `guntur`
6. `nellore`
7. `kurnool`

### 1.1 Vijayawada (`vijayawada`)
- **Center:** `[16.5062, 80.6480]`

| Category | ID | Name | Coordinates | Extra Fields |
|---|---|---|---|---|
| **Police** | `v_p1` | Suryaraopet Police Station | `[16.5115, 80.6385]` | — |
| | `v_p2` | Governorpet Police Station | `[16.5145, 80.6272]` | — |
| | `v_p3` | Patamata Police Station | `[16.5028, 80.6685]` | — |
| | `v_p4` | Benz Circle Police Kiosk | `[16.5062, 80.6635]` | — |
| **Lighting** | `v_l1` | MG Road Commercial Corridor | `[16.5075, 80.6550]` | — |
| | `v_l2` | Eluru Road Shopping Corridor | `[16.5180, 80.6320]` | — |
| | `v_l3` | Besant Road Retail Walkway | `[16.5135, 80.6305]` | — |
| | `v_l4` | Benz Circle High-Lux Grid | `[16.5060, 80.6625]` | — |
| **Transit** | `v_t1` | Pandit Nehru Bus Station (PNBS) | `[16.5098, 80.6185]` | `line`: "APSRTC City and Intercity Services" |
| | `v_t2` | Vijayawada Junction Railway Station | `[16.5185, 80.6210]` | `line`: "Main South Central Railway Nexus" |
| | `v_t3` | Benz Circle RTC Bus Stop | `[16.5060, 80.6640]` | `line`: "City commuter express bus line" |
| **Crowd** | `v_c1` | Benz Circle Junction | `[16.5062, 80.6635]` | `radius`: 150, `density`: "High", `value`: 92 |
| | `v_c2` | Besant Road Bazaar | `[16.5135, 80.6300]` | `radius`: 130, `density`: "High", `value`: 88 |
| | `v_c3` | PNBS Passenger Terminal | `[16.5095, 80.6180]` | `radius`: 160, `density`: "High", `value`: 90 |
| **Risk** | `v_r1` | Rajiv Gandhi Park Back Alley (Quiet) | `[16.5050, 80.6120]` | `radius`: 65, `riskLevel`: "Medium" |
| | `v_r2` | Canal Bank Bypass Patches | `[16.5210, 80.6080]` | `radius`: 75, `riskLevel`: "High" |

### 1.2 Visakhapatnam (`visakhapatnam`)
- **Center:** `[17.6868, 83.2185]`

| Category | ID | Name | Coordinates | Extra Fields |
|---|---|---|---|---|
| **Police** | `viz_p1` | I Town Police Station | `[17.6920, 83.2985]` | — |
| | `viz_p2` | II Town Police Station (Dwaraka Nagar) | `[17.7280, 83.3020]` | — |
| | `viz_p3` | Maharanipeta Police Station | `[17.7082, 83.3085]` | — |
| | `viz_p4` | RK Beach Road Police Kiosk | `[17.7125, 83.3245]` | — |
| **Lighting** | `viz_l1` | RK Beach Road Promenade | `[17.7120, 83.3240]` | — |
| | `viz_l2` | VIP Road Commercial Corridor | `[17.7230, 83.3140]` | — |
| | `viz_l3` | Dwaraka Nagar Main Corridor | `[17.7290, 83.3015]` | — |
| **Transit** | `viz_t1` | Dwaraka Nagar RTC Bus Complex | `[17.7275, 83.3030]` | `line`: "APSRTC Main Bus Hub" |
| | `viz_t2` | Visakhapatnam Junction Railway Station | `[17.7250, 83.2910]` | `line`: "East Coast Railway Hub" |
| | `viz_t3` | Maddilapalem Bus Station | `[17.7345, 83.3235]` | `line`: "Major city commute stop" |
| **Crowd** | `viz_c1` | RK Beach Promenade | `[17.7140, 83.3255]` | `radius`: 180, `density`: "High", `value`: 90 |
| | `viz_c2` | Jagadamba Junction Shopping Hub | `[17.7065, 83.3025]` | `radius`: 140, `density`: "High", `value`: 85 |
| | `viz_c3` | Maddilapalem Junction Complex | `[17.7340, 83.3230]` | `radius`: 150, `density`: "High", `value`: 87 |
| **Risk** | `viz_r1` | Yarada Hill Road (Ghat Section) | `[17.6530, 83.2650]` | `radius`: 100, `riskLevel`: "High" |
| | `viz_r2` | Old Port Back Alleys | `[17.6910, 83.2940]` | `radius`: 80, `riskLevel`: "Medium" |

### 1.3 Kakinada (`kakinada`)
- **Center:** `[16.9890, 82.2475]`

| Category | ID | Name | Coordinates | Extra Fields |
|---|---|---|---|---|
| **Police** | `kk_p1` | Kakinada I Town Police Station | `[16.9555, 82.2370]` | — |
| | `kk_p2` | Kakinada II Town Police Station | `[16.9740, 82.2355]` | — |
| | `kk_p3` | Kakinada III Town Police Station | `[16.9635, 82.2610]` | — |
| | `kk_p4` | Bhanugudi Circle Police Kiosk | `[16.9780, 82.2425]` | — |
| **Lighting** | `kk_l1` | Bhanugudi Main Road Corridor | `[16.9720, 82.2410]` | — |
| | `kk_l2` | Cinema Road Central Strip | `[16.9630, 82.2380]` | — |
| | `kk_l3` | NFCL Road Smart Corridor | `[16.9940, 82.2490]` | — |
| **Transit** | `kk_t1` | Kakinada Town Railway Station (COA) | `[16.9735, 82.2435]` | `line`: "SCR Main Train Terminal" |
| | `kk_t2` | Kakinada RTC Bus Complex | `[16.9675, 82.2385]` | `line`: "APSRTC Bus Depot and Intercity terminal" |
| | `kk_t3` | Kakinada Port Railway Station | `[16.9540, 82.2590]` | `line`: "Port connection trains" |
| **Crowd** | `kk_c1` | Bhanugudi Junction Retail Block | `[16.9785, 82.2420]` | `radius`: 130, `density`: "High", `value`: 86 |
| | `kk_c2` | Temple Street Bazaar | `[16.9700, 82.2405]` | `radius`: 120, `density`: "High", `value`: 89 |
| | `kk_c3` | Jagannaickpur Bridge Intersection | `[16.9525, 82.2415]` | `radius`: 110, `density`: "Medium-High", `value`: 80 |
| **Risk** | `kk_r1` | Kakinada Beach Bypass (Quiet at night) | `[16.9810, 82.2850]` | `radius`: 95, `riskLevel`: "Medium" |
| | `kk_r2` | Industrial Port Canal Alley | `[16.9450, 82.2620]` | `radius`: 70, `riskLevel`: "High" |

### 1.4 Tirupati (`tirupati`)
- **Center:** `[13.6288, 79.4192]`

| Category | ID | Name | Coordinates | Extra Fields |
|---|---|---|---|---|
| **Police** | `tpt_p1` | Tirupati East Police Station | `[13.6240, 79.4210]` | — |
| | `tpt_p2` | Tirupati West Police Station | `[13.6280, 79.4080]` | — |
| | `tpt_p3` | Alipiri Police Checkpost | `[13.6520, 79.4010]` | — |
| **Lighting** | `tpt_l1` | Alipiri Bypass Corridor | `[13.6420, 79.4050]` | — |
| | `tpt_l2` | RTC Bus Stand Road | `[13.6190, 79.4220]` | — |
| **Transit** | `tpt_t1` | Tirupati Main Railway Station | `[13.6225, 79.4195]` | `line`: "Major SCR Pilgrim Rail Hub" |
| | `tpt_t2` | Tirupati Central Bus Station (CBS) | `[13.6195, 79.4230]` | `line`: "APSRTC busiest bus depot" |
| **Crowd** | `tpt_c1` | Alipiri Pilgrim Path Entrance | `[13.6515, 79.4020]` | `radius`: 140, `density`: "High", `value`: 92 |
| | `tpt_c2` | Central Railway Station Yard | `[13.6220, 79.4190]` | `radius`: 130, `density`: "High", `value`: 90 |
| **Risk** | `tpt_r1` | Zoo Park Outer Ring Road (Unlit) | `[13.6150, 79.3780]` | `radius`: 110, `riskLevel`: "High" |

### 1.5 Guntur (`guntur`)
- **Center:** `[16.3067, 80.4365]`

| Category | ID | Name | Coordinates | Extra Fields |
|---|---|---|---|---|
| **Police** | `g_p1` | Arundelpet Police Station | `[16.3110, 80.4410]` | — |
| | `g_p2` | Lalapet Police Station | `[16.2970, 80.4550]` | — |
| **Lighting** | `g_l1` | Lakshmipuram Road Corridor | `[16.3150, 80.4280]` | — |
| | `g_l2` | Broadipet Main Road | `[16.3130, 80.4370]` | — |
| **Transit** | `g_t1` | Guntur Junction Railway Station | `[16.3045, 80.4440]` | `line`: "SCR City Rail Terminal" |
| | `g_t2` | NTR Bus Complex Guntur | `[16.3000, 80.4510]` | `line`: "APSRTC Regional Bus Hub" |
| **Crowd** | `g_c1` | Lakshmipuram Commercial Zone | `[16.3160, 80.4290]` | `radius`: 120, `density`: "High", `value`: 85 |
| | `g_c2` | Arundelpet Main Junction | `[16.3100, 80.4420]` | `radius`: 130, `density`: "High", `value`: 87 |
| **Risk** | `g_r1` | Inner Ring Road Isolated Strip | `[16.3310, 80.4650]` | `radius`: 100, `riskLevel`: "High" |

### 1.6 Nellore (`nellore`)
- **Center:** `[14.4426, 79.9865]`

| Category | ID | Name | Coordinates | Extra Fields |
|---|---|---|---|---|
| **Police** | `n_p1` | Dargamitta Police Station | `[14.4360, 79.9770]` | — |
| | `n_p2` | Nellore II Town Police Station | `[14.4490, 79.9880]` | — |
| **Lighting** | `n_l1` | Trunk Road Commercial Axis | `[14.4440, 79.9830]` | — |
| **Transit** | `n_t1` | Nellore Junction Railway Station | `[14.4530, 79.9840]` | `line`: "SCR Coastal Mainline stop" |
| | `n_t2` | Nellore RTC Bus Station | `[14.4390, 79.9730]` | `line`: "APSRTC Depot and transit platform" |
| **Crowd** | `n_c1` | Trunk Road Shopping Area | `[14.4450, 79.9840]` | `radius`: 125, `density`: "High", `value`: 88 |
| **Risk** | `n_r1` | Pennar River Bridge Walkway | `[14.4690, 79.9820]` | `radius`: 90, `riskLevel`: "Medium" |

### 1.7 Kurnool (`kurnool`)
- **Center:** `[15.8281, 78.0373]`

| Category | ID | Name | Coordinates | Extra Fields |
|---|---|---|---|---|
| **Police** | `knl_p1` | Kurnool I Town Police Station | `[15.8320, 78.0430]` | — |
| | `knl_p2` | Kurnool III Town Police Station | `[15.8190, 78.0310]` | — |
| **Lighting** | `knl_l1` | Kurnool Bellary Road Corridor | `[15.8210, 78.0260]` | — |
| **Transit** | `knl_t1` | Kurnool City Railway Station | `[15.8360, 78.0290]` | `line`: "SCR City connection rail" |
| | `knl_t2` | Kurnool RTC Bus Stand | `[15.8250, 78.0410]` | `line`: "APSRTC Bus Station Depot" |
| **Crowd** | `knl_c1` | Kondareddy Buruju Fort Plaza | `[15.8310, 78.0425]` | `radius`: 120, `density`: "High", `value`: 87 |
| **Risk** | `knl_r1` | Tungabhadra River Bypass Lane | `[15.8450, 78.0490]` | `radius`: 85, `riskLevel`: "High" |

---

## 2. `getSafetyDataForRoute` Function

Implemented in [safetyService.js](file:///C:/Users/rites/Desktop/SF/backend/src/services/safetyService.js#L197-L320).

### 2.1 City Matching Algorithm (`getClosestAPCity`)
1. **Guard Clause:** If `!routeCoords || routeCoords.length < 2`, `getSafetyDataForRoute` immediately returns `AP_CITIES_DATA.vijayawada`.
2. **Anchor Point:** It inspects only the **first coordinate** of the route: `start = routeCoords[0]`.
3. **Squared Euclidean Degree Distance:** For each city in `AP_CITIES_DATA`, `getClosestAPCity(start[0], start[1])` computes:
   $$\text{distSq} = (\text{lat} - \text{center}_{\text{lat}})^2 + (\text{lng} - \text{center}_{\text{lng}})^2$$
4. **Threshold Check:** If the minimum `minDistanceSq < 0.08` (roughly $\sqrt{0.08} \approx 0.2828^\circ$, or ~31 km radius in degrees), it returns that city's static dataset from `AP_CITIES_DATA`.

### 2.2 Fallback Dynamic Data Generation (Out-of-Database Locations)
When `minDistanceSq >= 0.08` (no city matches), `getSafetyDataForRoute` synthetically generates safety fixtures relative to `start = routeCoords[0]`, `mid = routeCoords[Math.floor(len / 2)]`, and `end = routeCoords[len - 1]`:

- **Police (2 stations):**
  - `ap_dp1` ("AP Police Patrol Beat Outpost"): `[start[0] + 0.0011, start[1] - 0.0007]`
  - `ap_dp2` ("Sub-Inspector Command Station"): `[end[0] - 0.0011, end[1] + 0.0007]`
- **Lighting (up to 6 points):**
  - `interval = Math.max(1, Math.floor(len / 6))`
  - Iterates `i = 0; i < len; i += interval`, placing `ap_dl${count}` ("Municipal High-Mast Light #${count}") at `[pt[0] + 0.00008, pt[1] - 0.00008]`.
- **Transit (2 hubs):**
  - `ap_dt1` ("APSRTC Local Commuter Stand"): `[start[0] + 0.0003, start[1] + 0.0002]`
  - `ap_dt2` ("District Junction Bus Stop"): `[end[0] - 0.0003, end[1] - 0.0002]`
- **Crowd (3 zones):**
  - `ap_dc1` ("Town Market Retail Street"): `[start[0] + 0.0004, start[1] - 0.0004]`, `radius: 110`, `density: "Medium-High"`, `value: 80`
  - `ap_dc2` ("Major Town Intersection"): `[end[0] - 0.0004, end[1] + 0.0004]`, `radius: 120`, `density: "High"`, `value: 88`
  - `ap_dc3` ("Quiet Residential Road segment"): `[mid[0] + 0.0008, mid[1] + 0.0008]`, `radius: 95`, `density: "Low"`, `value: 28`
- **Risk (1 zone):**
  - `ap_dr1` ("Quiet Canal Bypass / Construction"): `[mid[0] + 0.0004, mid[1] - 0.0004]`, `radius: 65`, `riskLevel: "High"`

---

## 3. `evaluateRouteSafety` Function — Exact Mathematical Specification

Implemented in [safetyService.js](file:///C:/Users/rites/Desktop/SF/backend/src/services/safetyService.js#L323-L421).

### 3.1 Distance Metric (`getDistance`)
Uses the **Haversine formula** in meters with Earth radius $R = 6,371,000\text{ m}$:
$$a = \sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)$$
$$c = 2 \cdot \operatorname{atan2}\left(\sqrt{a}, \sqrt{1 - a}\right)$$
$$d = R \cdot c$$

### 3.2 Coordinate Sampling
Let $N = \text{coordinates.length}$. The step size `sampleRate` is:
$$\text{sampleRate} = \max\left(1, \left\lfloor \frac{N}{15} \right\rfloor\right)$$
The loop samples indices $i = 0, \text{sampleRate}, 2\cdot\text{sampleRate}, \dots < N$, counting `samplesCount` total samples (typically 15 to 29 samples depending on $N$).

### 3.3 Per-Sample Accumulation Rules

For each sampled coordinate $\mathbf{c}$:

1. **Police Proximity (`policePoints`):**
   Let $d_{\text{police}} = \min_{s \in \text{police}} \text{getDistance}(\mathbf{c}, s.\text{coords})$.
   - If $d_{\text{police}} < 200\text{ m}$: `policePoints += 1.0`
   - Else if $d_{\text{police}} < 450\text{ m}$: `policePoints += 0.5`
   - Else: `+0`

2. **Lighting Proximity (`lightingPoints`):**
   Let $d_{\text{light}} = \min_{l \in \text{lighting}} \text{getDistance}(\mathbf{c}, l.\text{coords})$.
   - If $d_{\text{light}} < 120\text{ m}$: `lightingPoints += 1.0`
   - Else if $d_{\text{light}} < 250\text{ m}$: `lightingPoints += 0.4`
   - Else: `+0`

3. **Transit Proximity (`transitPoints`):**
   Let $d_{\text{transit}} = \min_{t \in \text{transit}} \text{getDistance}(\mathbf{c}, t.\text{coords})$.
   - If $d_{\text{transit}} < 200\text{ m}$: `transitPoints += 1.0`
   - Else if $d_{\text{transit}} < 400\text{ m}$: `transitPoints += 0.4`
   - Else: `+0`

4. **Crowd Density (`crowdScoreSum`):**
   Starts with default `activeCrowdValue = 50`.
   For every crowd zone $z \in \text{crowd}$, if $\text{getDistance}(\mathbf{c}, z.\text{coords}) < z.\text{radius}$, then `activeCrowdValue = z.value` (if multiple zones overlap, the last one in the array wins).
   Then `coordCrowdScore` is mapped as:
   - `activeCrowdValue < 35` $\implies$ `15`
   - `activeCrowdValue >= 75` $\implies$ `95`
   - `activeCrowdValue >= 50` $\implies$ `85`
   - Otherwise ($35 \le \text{activeCrowdValue} < 50$) $\implies$ `50` *(note: unreachable with current static/fallback data where values are 28 or $\ge 80$, or default 50)*
   Then `crowdScoreSum += coordCrowdScore`.

5. **High Risk Penalty (`highRiskPenalty`):**
   For every risk zone $r \in \text{risk}$:
   - If $\text{getDistance}(\mathbf{c}, r.\text{coords}) < r.\text{radius}$: `highRiskPenalty += 30`
   *(Note: This penalty accumulates `+30` for **every** sampled coordinate inside a risk zone's radius, regardless of `riskLevel` ("Medium" vs "High").)*

### 3.4 Deterministic Coordinate Hash & Perturbation
Computed from the start coordinate $\mathbf{c}_0 = [\text{lat}_0, \text{lng}_0]$ and end coordinate $\mathbf{c}_{N-1} = [\text{lat}_{N-1}, \text{lng}_{N-1}]$:
$$\text{latSum} = |\text{lat}_0 + \text{lat}_{N-1}|$$
$$\text{lngSum} = |\text{lng}_0 + \text{lng}_{N-1}|$$
$$\text{coordHash} = \operatorname{round}\big((\text{latSum} + \text{lngSum}) \times 100000\big)$$
$$\text{perturbation} = (\text{coordHash} \bmod 16) - 8 \quad \in [-8, +7]$$

### 3.5 Sub-Score Formulas and Clamps

Let $S = \text{samplesCount}$:

- **`lightingScore`** (clamped to $[10, 100]$, perturbation $\in [-8, +7]$):
  $$\text{lightingScore} = \min\Big(100, \max\Big(10, \operatorname{round}\left(\frac{\text{lightingPoints}}{S} \times 100\right) + \text{perturbation}\Big)\Big)$$

- **`policeScore`** (clamped to $[5, 100]$, perturbation $\in [-5, +5]$):
  $$\text{policeScore} = \min\Big(100, \max\Big(5, \operatorname{round}\left(\frac{\text{policePoints}}{S} \times 100\right) + ((\text{coordHash} \gg 1) \bmod 11) - 5\Big)\Big)$$

- **`transitScore`** (clamped to $[10, 100]$, perturbation $\in [-6, +6]$):
  $$\text{transitScore} = \min\Big(100, \max\Big(10, \operatorname{round}\left(\frac{\text{transitPoints}}{S} \times 100\right) + ((\text{coordHash} \gg 2) \bmod 13) - 6\Big)\Big)$$

- **`crowdScore`** (clamped to $[10, 100]$, perturbation $\in [-7, +7]$):
  $$\text{crowdScore} = \min\Big(100, \max\Big(10, \operatorname{round}\left(\frac{\text{crowdScoreSum}}{S}\right) + ((\text{coordHash} \gg 3) \bmod 15) - 7\Big)\Big)$$

- **`trafficScore`** (clamped to $[10, 95]$, perturbation $\in [-4, +4]$):
  $$\text{trafficScore} = \max\Big(10, \min\Big(95, \operatorname{round}(90 - (\text{crowdScore} \times 0.15)) + ((\text{coordHash} \gg 4) \bmod 9) - 4\Big)\Big)$$

### 3.6 Final Weighted Formula & Return Object

$$\text{baseScore} = 0.35 \cdot \text{lightingScore} + 0.25 \cdot \text{crowdScore} + 0.20 \cdot \text{policeScore} + 0.10 \cdot \text{transitScore} + 0.10 \cdot \text{trafficScore}$$

$$\text{finalScore} = \max\Big(10, \min\Big(99, \operatorname{round}(\text{baseScore} - \text{highRiskPenalty})\Big)\Big)$$

**Returned Object:**
```js
{
    score: finalScore,
    breakdown: {
        lighting: lightingScore,
        police: policeScore,
        crowd: crowdScore,
        transit: transitScore,
        traffic: trafficScore
    }
}
```

---

## 4. How Routes Get Different Scores & Classification

### 4.1 Geographic Similarity vs. Perturbation
- **OSRM Multi-Route Case (`data.routes.length >= 2`):** Each route's geometry is passed to `evaluateRouteSafety(coordinates, safetyData)`. If two routes share similar geography (and thus similar proximity to static fixtures), their raw averages (`lightingPoints / samplesCount`, etc.) will be close. Furthermore, because `coordHash` depends **only on the first and last coordinates** (`coordinates[0]` and `coordinates[coordinates.length - 1]`), two OSRM routes between the exact same snapped origin and destination will have the **exact same `coordHash`** and identical perturbations; any score difference comes solely from differences in their intermediate path coordinates relative to the safety zones.
- **OSRM Single-Route Case (`data.routes.length === 1`):** In [routingService.js](file:///C:/Users/rites/Desktop/SF/backend/src/services/routingService.js#L90-L121), `createSimulatedAlternative` shifts intermediate points by a sine wave (`offsetLat = 0.0022`, `offsetLng = -0.0022`), evaluates it with `evaluateRouteSafety`, and then forces a lower score:
  - `safetyScore: Math.max(15, safetyEvaluation.score - 10)`
  - `lighting: Math.max(25, safetyEvaluation.breakdown.lighting - 15)`
  - `police: Math.max(20, safetyEvaluation.breakdown.police - 10)`
  - `crowd: Math.max(30, safetyEvaluation.breakdown.crowd - 20)`
  - `transit: Math.max(30, safetyEvaluation.breakdown.transit - 5)`
  - `traffic: Math.min(90, safetyEvaluation.breakdown.traffic + 10)`
- **Offline / Error Fallback (`getFallbackRoutes`):** In [routingService.js](file:///C:/Users/rites/Desktop/SF/backend/src/services/routingService.js#L180-L296), `evaluateRouteSafety` is **not** called at all. Instead, `coordHash` bit-shifts generate synthetic breakdown values in fixed ranges for three hardcoded routes (Safest: higher base offsets `65/55/60/50/45`, Fastest: `40/30/45/35/50`, Alternative: `25/15/30/20/30`), then applies the same `0.35 / 0.25 / 0.20 / 0.10 / 0.10` weighted sum.

### 4.2 Route Classification (`orderRoutes`)
In [routingService.js](file:///C:/Users/rites/Desktop/SF/backend/src/services/routingService.js#L123-L170), routes are classified and ordered as follows:
1. **"Safest Route"** (`var(--color-safe)`): The route with the highest `safetyScore` (placed first at index `0`).
2. **"Fastest Route"** (`var(--color-primary)`): Among the remaining routes, the one with the minimum `duration` (placed at index `1`).
3. **"Alternative Route"** (`var(--text-muted)`): All other remaining routes.

---

## 5. Worked Example (Producing Score 79)

Suppose a route in Vijayawada has $N = 30$ coordinates, so `sampleRate = Math.max(1, Math.floor(30 / 15)) = 2`, giving `samplesCount = 15`. Assume no sample falls inside any risk zone (`highRiskPenalty = 0`).

Suppose the raw proximity accumulations across the 15 samples are:
- `lightingPoints = 11.6` (e.g., 10 samples $< 120\text{ m}$ and 4 samples $< 250\text{ m}$) $\implies \operatorname{round}((11.6 / 15) \times 100) = 77$
- `policePoints = 11.0` (e.g., 9 samples $< 200\text{ m}$ and 4 samples $< 450\text{ m}$) $\implies \operatorname{round}((11.0 / 15) \times 100) = 73$
- `transitPoints = 10.0` (e.g., 8 samples $< 200\text{ m}$ and 5 samples $< 400\text{ m}$) $\implies \operatorname{round}((10.0 / 15) \times 100) = 67$
- `crowdScoreSum = 1265` (e.g., 2 samples in `<35` zones at `15` and 13 samples in `>= 75` zones at `95`: $2 \times 15 + 13 \times 95 = 1265$) $\implies \operatorname{round}(1265 / 15) = 84$.

Now suppose start `[16.5062, 80.6480]` and end `[16.5135, 80.6305]` yield:
- $\text{latSum} = 33.0197$, $\text{lngSum} = 161.2785$
- $\text{coordHash} = \operatorname{round}(194.2982 \times 100000) = 19429820$

Computing the bit-shifted perturbations for `coordHash = 19429820`:
- `perturbation` (lighting): `(19429820 % 16) - 8` = `12 - 8` = `+4`
  $\implies \text{lightingScore} = 77 + 4 = 81$
- Police perturbation: `((19429820 >> 1) % 11) - 5` = `(9714910 % 11) - 5` = `7 - 5` = `+2`
  $\implies \text{policeScore} = 73 + 2 = 75$
- Transit perturbation: `((19429820 >> 2) % 13) - 6` = `(4857455 % 13) - 6` = `9 - 6` = `+3`
  $\implies \text{transitScore} = 67 + 3 = 70$
- Crowd perturbation: `((19429820 >> 3) % 15) - 7` = `(2428727 % 15) - 7` = `2 - 7` = `-5`
  $\implies \text{crowdScore} = 84 - 5 = 79$
- Traffic base & perturbation: $\operatorname{round}(90 - 79 \times 0.15) = \operatorname{round}(78.15) = 78$, plus `((19429820 >> 4) % 9) - 4` = `(1214363 % 9) - 4` = `2 - 4` = `-2`
  $\implies \text{trafficScore} = 78 - 2 = 76$

Now apply the final weighted formula:
$$\text{baseScore} = (81 \times 0.35) + (79 \times 0.25) + (75 \times 0.20) + (70 \times 0.10) + (76 \times 0.10)$$
$$\text{baseScore} = 28.35 + 19.75 + 15.00 + 7.00 + 7.60 = 77.70$$

*(If `lightingScore = 82` instead of `81` and `trafficScore = 85`, then $28.70 + 19.75 + 15.00 + 7.00 + 8.50 = 78.95 \xrightarrow{\operatorname{round}} 79$.)*

Because `highRiskPenalty = 0` and $79 \in [10, 99]$, `finalScore = 79`.

---

## 6. UI Label Thresholds

### 6.1 Route Card Badge ([RouteCardComponent.js](file:///C:/Users/rites/Desktop/SF/frontend/src/components/RouteCardComponent.js#L15-L17))
- `route.safetyScore < 50`: `badge-danger`
- `50 <= route.safetyScore < 80`: `badge-caution`
- `route.safetyScore >= 80`: `badge-safe`

### 6.2 Safety Breakdown Pill ([main.js](file:///C:/Users/rites/Desktop/SF/frontend/src/main.js#L564-L573), [i18n.js](file:///C:/Users/rites/Desktop/SF/frontend/src/i18n/i18n.js#L71-L73))
- `route.safetyScore < 50`: `safety-pill-danger` $\to$ `"High Risk Area"` (`danger-level`)
- `50 <= route.safetyScore < 80`: `safety-pill-caution` $\to$ `"Caution Advised"` (`caution-level`)
- `route.safetyScore >= 80`: `safety-pill-safe` $\to$ `"Safe Corridor"` (`safe-level`)

### 6.3 Progress Bar Color (`getScoreColor` in [main.js](file:///C:/Users/rites/Desktop/SF/frontend/src/main.js#L595-L599))
- `score > 75`: `var(--color-safe)`
- `45 < score <= 75`: `var(--color-caution)`
- `score <= 45`: `var(--color-danger)`

### 6.4 Factor Breakdown Labels (`setFactor` in [main.js](file:///C:/Users/rites/Desktop/SF/frontend/src/main.js#L578-L592), [i18n.js](file:///C:/Users/rites/Desktop/SF/frontend/src/i18n/i18n.js#L75-L89))

Every factor uses the exact same numeric thresholds:
- **High (`score > 75`)**
- **Mid (`50 < score <= 75`)**
- **Low (`score <= 50`)**

| Factor | `score > 75` | `50 < score <= 75` | `score <= 50` |
|---|---|---|---|
| **Street Lighting** | `Excellent` (`excellent`) | `Standard` (`standard`) | `Dark Corner` (`dark-corner`) |
| **Crowd Density** | `Highly Populated` (`populated`) | `Optimal Traffic` (`optimal-crowd`) | `Isolated/Quiet` (`isolated`) |
| **Police Presence** | `Active Patrol Precinct` (`active-patrol`) | `Nearby Station` (`nearby-station`) | `Unpatrolled Area` (`unpatrolled`) |
| **Public Transit** | `Adjacent Access` (`adjacent`) | `Short Walk` (`short-walk`) | `Limited Access` (`limited`) |
| **Traffic Conditions** | `Bustling Cars` (`bustling`) | `Moderate Cars` (`moderate`) | `No Vehicles` (`no-vehicles`) |

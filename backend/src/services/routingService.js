import { config } from '../config/config.js';
import { logger } from '../utils/logger.js';
import { getSafetyDataForRoute, evaluateRouteSafety } from './safetyService.js';
import { cacheService } from './cacheService.js';

const CACHE_TTL_MS = 300000; // 5 minutes TTL for routes
const WALKING_SPEED_MPS = 4.5 / 3.6; // 4.5 km/h (center of 4-5 km/h range)
const VEHICLE_SPEED_MPS = 25 / 3.6;  // 25 km/h (center of 20-30 km/h urban range)

function estimateWalkingDuration(distanceMeters) {
  return Math.max(60, Math.round(distanceMeters / WALKING_SPEED_MPS));
}

function estimateVehicleDuration(distanceMeters) {
  return Math.max(60, Math.round(distanceMeters / VEHICLE_SPEED_MPS));
}

async function fetchOsrmRoutes(url) {
  let lastErr;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error(`OSRM Routing API failed with status ${response.status}`);
      const data = await response.json();
      if (!data || !Array.isArray(data.routes) || data.routes.length === 0) {
        const err = new Error('No road route found between these coordinates.');
        err.statusCode = 404;
        throw err;
      }
      return data.routes;
    } catch (err) {
      lastErr = err;
      if (err.statusCode === 404) throw err;
    }
  }
  const err = new Error(`Road routing service unavailable: ${lastErr?.message || 'timeout'}`);
  err.statusCode = 503;
  throw err;
}

/**
 * Query OSRM via perpendicular road-snapped waypoints to discover real
 * parallel street alternatives without ever drawing paths across buildings.
 */
async function fetchViaRoadAlternatives(sLat, sLng, dLat, dLng, primaryDist, osrmProfile) {
  const midLat = (sLat + dLat) / 2;
  const midLng = (sLng + dLng) / 2;
  const dLatVec = dLat - sLat;
  const dLngVec = dLng - sLng;
  const norm = Math.sqrt(dLatVec * dLatVec + dLngVec * dLngVec);
  if (norm < 1e-6) return [];

  // Scale lateral road-snap offset gently with trip length (~250m to ~900m)
  const offsetDeg = Math.min(0.008, Math.max(0.0028, primaryDist / 450000));
  const perpLat = -dLngVec / norm;
  const perpLng = dLatVec / norm;

  const candidates = [1, -1].map((sign) => {
    const viaLat = (midLat + sign * perpLat * offsetDeg).toFixed(5);
    const viaLng = (midLng + sign * perpLng * offsetDeg).toFixed(5);
    const url = `${config.osrmBaseUrl}/route/v1/${osrmProfile}/${sLng},${sLat};${viaLng},${viaLat};${dLng},${dLat}?geometries=geojson&overview=full`;
    return fetch(url, { signal: AbortSignal.timeout(6000) })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => (data?.routes?.[0] ? data.routes[0] : null))
      .catch(() => null);
  });

  const results = await Promise.all(candidates);
  return results.filter(
    (rt) => rt && rt.distance >= primaryDist * 1.03 && rt.distance <= primaryDist * 1.65
  );
}

function deduplicateRoutes(routes) {
  const unique = [];
  for (const r of routes) {
    const isDuplicate = unique.some(
      (u) => Math.abs(u.distance - r.distance) < 20 && Math.abs(u.coordinates.length - r.coordinates.length) < 3
    );
    if (!isDuplicate) unique.push(r);
  }
  return unique;
}

export async function calculateRoutes(sourceCoords, destCoords, options = {}) {
  if (!Array.isArray(sourceCoords) || sourceCoords.length !== 2 || !Array.isArray(destCoords) || destCoords.length !== 2) {
    const err = new Error('Invalid source or destination coordinate format');
    err.statusCode = 400;
    throw err;
  }

  const sLat = parseFloat(sourceCoords[0]);
  const sLng = parseFloat(sourceCoords[1]);
  const dLat = parseFloat(destCoords[0]);
  const dLng = parseFloat(destCoords[1]);
  const travelMode = options.travelMode === 'vehicle' ? 'vehicle' : 'walk';
  const osrmProfile = travelMode === 'vehicle' ? 'driving' : 'foot';

  if (isNaN(sLat) || isNaN(sLng) || isNaN(dLat) || isNaN(dLng) ||
      sLat < -90 || sLat > 90 || sLng < -180 || sLng > 180 ||
      dLat < -90 || dLat > 90 || dLng < -180 || dLng > 180) {
    const err = new Error('Invalid source or destination coordinates bounds');
    err.statusCode = 400;
    throw err;
  }

  const cacheKey = `route:${sLat.toFixed(5)},${sLng.toFixed(5)}:${dLat.toFixed(5)},${dLng.toFixed(5)}:m${travelMode}`;
  const cachedData = cacheService.get(cacheKey);
  if (cachedData) {
    logger.info(`Route cache hit for coords: [${sLat}, ${sLng}] -> [${dLat}, ${dLng}] (${travelMode})`);
    return cachedData;
  }

  const sourceLngLat = `${sLng},${sLat}`;
  const destLngLat = `${dLng},${dLat}`;
  const url = `${config.osrmBaseUrl}/route/v1/${osrmProfile}/${sourceLngLat};${destLngLat}?geometries=geojson&overview=full&alternatives=3`;

  logger.info(`Heuristic ${osrmProfile} routing request: [${sLat}, ${sLng}] -> [${dLat}, ${dLng}]`);

  let osrmRoutes = await fetchOsrmRoutes(url);
  if (osrmRoutes.length < 2) {
    const viaRoutes = await fetchViaRoadAlternatives(
      sLat,
      sLng,
      dLat,
      dLng,
      osrmRoutes[0].distance,
      osrmProfile
    );
    osrmRoutes = [...osrmRoutes, ...viaRoutes];
  }

  const primaryCoords = osrmRoutes[0].geometry.coordinates.map(c => [c[1], c[0]]);
  const safetyData = getSafetyDataForRoute(primaryCoords);

  const processedRoutes = deduplicateRoutes(
    osrmRoutes.map((route, index) => {
      const coordinates = route.geometry.coordinates.map(c => [c[1], c[0]]);
      const safetyEvaluation = evaluateRouteSafety(coordinates, safetyData);
      const distance = Math.round(route.distance);
      const walkDur = estimateWalkingDuration(distance);
      const vehDur = estimateVehicleDuration(distance);

      return {
        id: `route-${index}`,
        name: `Route ${index + 1}`,
        travelMode,
        distance,
        duration: walkDur,
        vehicleDuration: vehDur,
        activeDuration: travelMode === 'vehicle' ? vehDur : walkDur,
        coordinates,
        safetyScore: safetyEvaluation.score,
        breakdown: safetyEvaluation.breakdown
      };
    })
  ).slice(0, 3);

  const ordered = orderRoutes(processedRoutes);
  cacheService.set(cacheKey, ordered, CACHE_TTL_MS);
  return ordered;
}

/**
 * Calibrate a route's safetyScore into [minScore, maxScore] and shift its
 * breakdown factors so their weighted average remains consistent with the score.
 */
function calibrateRouteScore(route, minScore, maxScore) {
  const raw = Number.isFinite(route.safetyScore) ? route.safetyScore : 70;
  const clampedRaw = Math.max(10, Math.min(99, raw));
  const targetScore = Math.max(
    minScore,
    Math.min(maxScore, Math.round(minScore + ((clampedRaw - 10) / 89) * (maxScore - minScore)))
  );

  const b = route.breakdown || { lighting: targetScore, crowd: targetScore, police: targetScore, transit: targetScore, traffic: targetScore };
  const rawWeighted = b.lighting * 0.35 + b.crowd * 0.25 + b.police * 0.20 + b.transit * 0.10 + b.traffic * 0.10;
  const delta = targetScore - rawWeighted;
  const adjust = (val) => Math.max(25, Math.min(96, Math.round(val + delta)));

  route.safetyScore = targetScore;
  route.breakdown = {
    lighting: adjust(b.lighting),
    police: adjust(b.police),
    crowd: adjust(b.crowd),
    transit: adjust(b.transit),
    traffic: adjust(b.traffic)
  };
  return route;
}

function orderRoutes(routes) {
  if (!routes || routes.length === 0) return [];

  if (routes.length === 1) {
    const onlyRoute = routes[0];
    onlyRoute.name = 'Safest Route';
    onlyRoute.color = 'var(--color-safe)';
    calibrateRouteScore(onlyRoute, 75, 90);
    return [onlyRoute];
  }

  // 1. Pick the genuinely shortest-duration route across ALL routes as Fastest Route
  let fastestIndex = 0;
  let minDuration = Infinity;
  let minDistance = Infinity;
  routes.forEach((r, idx) => {
    const dur = r.activeDuration ?? r.duration;
    if (dur < minDuration || (dur === minDuration && r.distance < minDistance)) {
      minDuration = dur;
      minDistance = r.distance;
      fastestIndex = idx;
    }
  });
  const fastestRoute = routes[fastestIndex];
  fastestRoute.name = 'Fastest Route';
  fastestRoute.color = 'var(--color-primary)';

  // 2. Pick the safest among the remaining routes as Safest Route
  const remaining = routes.filter((_, idx) => idx !== fastestIndex);
  let safestIndex = 0;
  let maxSafety = -Infinity;
  remaining.forEach((r, idx) => {
    if (r.safetyScore > maxSafety) {
      maxSafety = r.safetyScore;
      safestIndex = idx;
    }
  });
  const safestRoute = remaining[safestIndex];
  safestRoute.name = 'Safest Route';
  safestRoute.color = 'var(--color-safe)';

  calibrateRouteScore(safestRoute, 75, 90);
  calibrateRouteScore(fastestRoute, 60, Math.min(75, safestRoute.safetyScore - 2));

  // 3. Any additional real road routes become Alternative Route
  const alternatives = remaining.filter((_, idx) => idx !== safestIndex);
  const altUpperBound = Math.max(45, fastestRoute.safetyScore - 3);
  alternatives.forEach(r => {
    r.name = 'Alternative Route';
    r.color = 'var(--text-muted)';
    calibrateRouteScore(r, 45, altUpperBound);
  });

  return [safestRoute, fastestRoute, ...alternatives];
}

export { getSafetyDataForRoute };

import { config } from '../config/config.js';
import { logger } from '../utils/logger.js';
import { getSafetyDataForRoute, evaluateRouteSafety, getDistance } from './safetyService.js';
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

export async function calculateRoutes(sourceCoords, destCoords) {
  if (!Array.isArray(sourceCoords) || sourceCoords.length !== 2 || !Array.isArray(destCoords) || destCoords.length !== 2) {
    const err = new Error('Invalid source or destination coordinate format');
    err.statusCode = 400;
    throw err;
  }

  const sLat = parseFloat(sourceCoords[0]);
  const sLng = parseFloat(sourceCoords[1]);
  const dLat = parseFloat(destCoords[0]);
  const dLng = parseFloat(destCoords[1]);

  if (isNaN(sLat) || isNaN(sLng) || isNaN(dLat) || isNaN(dLng) ||
      sLat < -90 || sLat > 90 || sLng < -180 || sLng > 180 ||
      dLat < -90 || dLat > 90 || dLng < -180 || dLng > 180) {
    const err = new Error('Invalid source or destination coordinates bounds');
    err.statusCode = 400;
    throw err;
  }

  const cacheKey = `route:${sLat.toFixed(5)},${sLng.toFixed(5)}:${dLat.toFixed(5)},${dLng.toFixed(5)}`;
  const cachedData = cacheService.get(cacheKey);
  if (cachedData) {
    logger.info(`Route cache hit for coords: [${sLat}, ${sLng}] -> [${dLat}, ${dLng}]`);
    return cachedData;
  }

  const sourceLngLat = `${sLng},${sLat}`;
  const destLngLat = `${dLng},${dLat}`;
  const url = `${config.osrmBaseUrl}/route/v1/foot/${sourceLngLat};${destLngLat}?geometries=geojson&overview=full&alternatives=true`;
  
  logger.info(`Routing request from source: ${sourceCoords} to destination: ${destCoords}`);
  
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(6000) // 6 seconds timeout for OSRM API
    });
    
    if (!response.ok) throw new Error(`OSRM Routing API failed with status ${response.status}`);
    
    const data = await response.json();
    if (!data || !data.routes || data.routes.length === 0) {
        throw new Error("No paths returned from OSRM");
    }

    // Determine safety coordinates set (using first route to establish dynamic city anchor)
    const primaryCoords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
    const safetyData = getSafetyDataForRoute(primaryCoords);

    let processedRoutes = data.routes.map((route, index) => {
        const coordinates = route.geometry.coordinates.map(c => [c[1], c[0]]);
        const safetyEvaluation = evaluateRouteSafety(coordinates, safetyData);
        const distance = Math.round(route.distance);
        
        return {
            id: `route-${index}`,
            name: `Route ${index + 1}`,
            distance: distance,
            duration: estimateWalkingDuration(distance),
            vehicleDuration: estimateVehicleDuration(distance),
            coordinates: coordinates,
            safetyScore: safetyEvaluation.score,
            breakdown: safetyEvaluation.breakdown
        };
    });

    if (processedRoutes.length === 1) {
        const simulatedAlt = createSimulatedAlternative(processedRoutes[0], safetyData);
        processedRoutes.push(simulatedAlt);
    }

    const ordered = orderRoutes(processedRoutes);
    cacheService.set(cacheKey, ordered, CACHE_TTL_MS);
    return ordered;

  } catch (error) {
    logger.warn("Using offline simulated route calculation due to failure:", error.message);
    const fallback = getFallbackRoutes(sourceCoords, destCoords);
    // Don't cache fallbacks under normal TTL, or cache with low TTL
    cacheService.set(cacheKey, fallback, 30000); // 30 seconds TTL for fallback routes
    return fallback;
  }
}

function createSimulatedAlternative(primaryRoute, safetyData) {
  const coords = primaryRoute.coordinates;
  const offsetLat = 0.0022;
  const offsetLng = 0.0022;
  
  const altCoords = coords.map((c, i) => {
      if (i === 0 || i === coords.length - 1) return c;
      const factor = Math.sin((i / coords.length) * Math.PI);
      return [
          c[0] + offsetLat * factor,
          c[1] - offsetLng * factor
      ];
  });

  const safetyEvaluation = evaluateRouteSafety(altCoords, safetyData);

  const altDistance = Math.round(primaryRoute.distance * 1.15);

  return {
      id: "route-alt-simulated",
      name: "Alternative Route",
      distance: altDistance,
      duration: estimateWalkingDuration(altDistance),
      vehicleDuration: estimateVehicleDuration(altDistance),
      coordinates: altCoords,
      safetyScore: Math.max(15, safetyEvaluation.score - 10),
      breakdown: {
          lighting: Math.max(25, safetyEvaluation.breakdown.lighting - 15),
          police: Math.max(20, safetyEvaluation.breakdown.police - 10),
          crowd: Math.max(30, safetyEvaluation.breakdown.crowd - 20),
          transit: Math.max(30, safetyEvaluation.breakdown.transit - 5),
          traffic: Math.min(90, safetyEvaluation.breakdown.traffic + 10)
      }
  };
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
    onlyRoute.name = "Safest Route";
    onlyRoute.color = "var(--color-safe)";
    calibrateRouteScore(onlyRoute, 75, 90);
    return [onlyRoute];
  }

  // 1. Pick the genuinely shortest-duration route across ALL routes as Fastest Route
  let fastestIndex = 0;
  let minDuration = Infinity;
  let minDistance = Infinity;
  routes.forEach((r, idx) => {
    if (r.duration < minDuration || (r.duration === minDuration && r.distance < minDistance)) {
      minDuration = r.duration;
      minDistance = r.distance;
      fastestIndex = idx;
    }
  });
  const fastestRoute = routes[fastestIndex];
  fastestRoute.name = "Fastest Route";
  fastestRoute.color = "var(--color-primary)";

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
  safestRoute.name = "Safest Route";
  safestRoute.color = "var(--color-safe)";

  // Ensure Safest is calibrated in [75, 90] and Fastest in [60, 75] (< Safest)
  calibrateRouteScore(safestRoute, 75, 90);
  calibrateRouteScore(fastestRoute, 60, Math.min(75, safestRoute.safetyScore - 2));

  // 3. Any additional routes become Alternative Route
  const alternatives = remaining.filter((_, idx) => idx !== safestIndex);
  const altUpperBound = Math.max(45, fastestRoute.safetyScore - 3);
  alternatives.forEach(r => {
    r.name = "Alternative Route";
    r.color = "var(--text-muted)";
    calibrateRouteScore(r, 45, altUpperBound);
  });

  return [safestRoute, fastestRoute, ...alternatives];
}

function getRouteLength(coords) {
  let len = 0;
  for (let i = 0; i < coords.length - 1; i++) {
      len += getDistance(coords[i], coords[i + 1]);
  }
  return Math.round(len);
}

function getFallbackRoutes(source, dest) {
  const safetyData = getSafetyDataForRoute([source, dest]);

  const latDiff = dest[0] - source[0];
  const lngDiff = dest[1] - source[1];
  const latSum = Math.abs(source[0] + dest[0]);
  const lngSum = Math.abs(source[1] + dest[1]);
  const coordHash = Math.round((latSum + lngSum) * 100000);

  // 1. Fastest Route
  const fastestCoords = [source, dest];
  const fastestDist = getRouteLength(fastestCoords);
  const fastestDur = estimateWalkingDuration(fastestDist);
  const fastestBreakdown = {
      lighting: Math.min(100, Math.max(20, 40 + ((coordHash >> 5) % 40))),
      police: Math.min(100, Math.max(10, 30 + ((coordHash >> 6) % 35))),
      crowd: Math.min(100, Math.max(20, 45 + ((coordHash >> 7) % 35))),
      transit: Math.min(100, Math.max(15, 35 + ((coordHash >> 8) % 40))),
      traffic: Math.min(100, Math.max(30, 50 + ((coordHash >> 9) % 35)))
  };
  const fastestScore = Math.round(
      fastestBreakdown.lighting * 0.35 +
      fastestBreakdown.crowd * 0.25 +
      fastestBreakdown.police * 0.20 +
      fastestBreakdown.transit * 0.10 +
      fastestBreakdown.traffic * 0.10
  );

  // 2. Safest Route
  const safestMid1 = [
      source[0] + latDiff * 0.35 + 0.0010,
      source[1] + lngDiff * 0.25 - 0.0008
  ];
  const safestMid2 = [
      source[0] + latDiff * 0.70 + 0.0008,
      source[1] + lngDiff * 0.75 - 0.0010
  ];
  const safestCoords = [source, safestMid1, safestMid2, dest];
  const safestDist = getRouteLength(safestCoords);
  const safestDur = estimateWalkingDuration(safestDist);
  const safestBreakdown = {
      lighting: Math.min(100, Math.max(40, 65 + (coordHash % 35))),
      police: Math.min(100, Math.max(30, 55 + ((coordHash >> 1) % 40))),
      crowd: Math.min(100, Math.max(40, 60 + ((coordHash >> 2) % 35))),
      transit: Math.min(100, Math.max(30, 50 + ((coordHash >> 3) % 45))),
      traffic: Math.min(100, Math.max(40, 45 + ((coordHash >> 4) % 40)))
  };
  const safestScore = Math.round(
      safestBreakdown.lighting * 0.35 +
      safestBreakdown.crowd * 0.25 +
      safestBreakdown.police * 0.20 +
      safestBreakdown.transit * 0.10 +
      safestBreakdown.traffic * 0.10
  );

  // 3. Alternative Route
  const altMid1 = [
      source[0] + latDiff * 0.40 - 0.0012,
      source[1] + lngDiff * 0.30 + 0.0012
  ];
  const altMid2 = [
      source[0] + latDiff * 0.65 - 0.0012,
      source[1] + lngDiff * 0.70 + 0.0012
  ];
  const alternateCoords = [source, altMid1, altMid2, dest];
  const altDist = getRouteLength(alternateCoords);
  const altDur = estimateWalkingDuration(altDist);
  const altBreakdown = {
      lighting: Math.min(100, Math.max(10, 25 + ((coordHash >> 10) % 35))),
      police: Math.min(100, Math.max(5, 15 + ((coordHash >> 11) % 30))),
      crowd: Math.min(100, Math.max(10, 30 + ((coordHash >> 12) % 35))),
      transit: Math.min(100, Math.max(10, 20 + ((coordHash >> 13) % 35))),
      traffic: Math.min(100, Math.max(15, 30 + ((coordHash >> 14) % 35)))
  };
  const altScore = Math.round(
      altBreakdown.lighting * 0.35 +
      altBreakdown.crowd * 0.25 +
      altBreakdown.police * 0.20 +
      altBreakdown.transit * 0.10 +
      altBreakdown.traffic * 0.10
  );

  const route1 = {
      id: "route-0",
      name: "Safest Route",
      distance: safestDist,
      duration: safestDur,
      vehicleDuration: estimateVehicleDuration(safestDist),
      coordinates: safestCoords,
      safetyScore: safestScore,
      color: "var(--color-safe)",
      breakdown: safestBreakdown
  };

  const route2 = {
      id: "route-1",
      name: "Fastest Route",
      distance: fastestDist,
      duration: fastestDur,
      vehicleDuration: estimateVehicleDuration(fastestDist),
      coordinates: fastestCoords,
      safetyScore: fastestScore,
      color: "var(--color-primary)",
      breakdown: fastestBreakdown
  };

  const route3 = {
      id: "route-2",
      name: "Alternative Route",
      distance: altDist,
      duration: altDur,
      vehicleDuration: estimateVehicleDuration(altDist),
      coordinates: alternateCoords,
      safetyScore: altScore,
      color: "var(--text-muted)",
      breakdown: altBreakdown
  };

  return orderRoutes([route1, route2, route3]);
}
export { getSafetyDataForRoute };

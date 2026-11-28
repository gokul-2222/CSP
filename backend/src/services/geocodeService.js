import { config } from '../config/config.js';
import { logger } from '../utils/logger.js';
import { cacheService } from './cacheService.js';

const CACHE_TTL_MS = 3600 * 1000; // 1 hour for geocoding results
const NOMINATIM_TIMEOUT_MS = 10000; // 10s — Nominatim can be slow under load

// Common headers for all Nominatim requests (required by usage policy)
const NOMINATIM_HEADERS = {
  'User-Agent': 'SafeRouteNavigator/1.0 (educational project; contact: support@saferoute.local)',
  'Accept': 'application/json',
  'Accept-Language': 'en,hi,ta,kn,te'
};

/**
 * Search for places by text query.
 * Uses Nominatim /search with format=jsonv2.
 * Returns an array of result objects with lat, lon, display_name, type, etc.
 */
export async function searchAddress(query) {
  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    const err = new Error('Invalid search query');
    err.statusCode = 400;
    throw err;
  }

  const trimmed = query.trim();
  const cacheKey = `search:${trimmed.toLowerCase()}`;
  const cachedData = cacheService.get(cacheKey);
  if (cachedData) {
    logger.info(`Geocode cache hit for query: "${trimmed}"`);
    return cachedData;
  }

  // Build URL with format=jsonv2 for richer response structure
  const params = new URLSearchParams({
    q: trimmed,
    format: 'jsonv2',
    limit: '10',
    addressdetails: '1',
    'accept-language': 'en'
  });

  const url = `${config.nominatimBaseUrl}/search?${params.toString()}`;
  logger.info(`Proxying geocode search: "${trimmed}" → ${url}`);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), NOMINATIM_TIMEOUT_MS);

    let response;
    try {
      response = await fetch(url, {
        signal: controller.signal,
        headers: NOMINATIM_HEADERS
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (response.status === 429) {
      logger.warn('Nominatim rate limit hit (429).');
      const err = new Error('Geocoding service is temporarily rate-limited. Please wait a moment.');
      err.statusCode = 429;
      throw err;
    }

    if (!response.ok) {
      logger.warn(`Nominatim search returned HTTP ${response.status}`);
      const err = new Error(`Geocoding service returned an error (HTTP ${response.status})`);
      err.statusCode = response.status >= 500 ? 503 : 502;
      throw err;
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      logger.warn('Nominatim search returned unexpected non-array response');
      return [];
    }

    // Normalise to a consistent shape
    const results = data.map(item => ({
      lat: item.lat,
      lon: item.lon,
      display_name: item.display_name,
      type: item.type || item.category || '',
      importance: item.importance || 0,
      place_id: item.place_id
    }));

    logger.info(`Geocode search "${trimmed}" → ${results.length} results`);
    cacheService.set(cacheKey, results, CACHE_TTL_MS);
    return results;

  } catch (error) {
    // AbortController fires 'AbortError', not 'TimeoutError'
    if (error.name === 'AbortError' || error.name === 'TimeoutError') {
      logger.warn(`Nominatim search timed out after ${NOMINATIM_TIMEOUT_MS}ms for query: "${trimmed}"`);
      const err = new Error('Geocoding search timed out. The mapping service may be slow — please try again.');
      err.statusCode = 504;
      throw err;
    }
    // Re-throw structured errors as-is
    if (error.statusCode) throw error;

    logger.error('Nominatim search unexpected error:', error.message);
    const err = new Error('Geocoding service unavailable. Please try again shortly.');
    err.statusCode = 503;
    throw err;
  }
}

/**
 * Reverse geocode a coordinate pair.
 * Uses Nominatim /reverse with format=jsonv2.
 * Returns an object with display_name and address components.
 */
export async function reverseGeocode(lat, lon) {
  const latitude = parseFloat(lat);
  const longitude = parseFloat(lon);

  if (
    isNaN(latitude) || isNaN(longitude) ||
    latitude < -90 || latitude > 90 ||
    longitude < -180 || longitude > 180
  ) {
    const err = new Error('Invalid latitude or longitude coordinates');
    err.statusCode = 400;
    throw err;
  }

  const cacheKey = `reverse:${latitude.toFixed(5)},${longitude.toFixed(5)}`;
  const cachedData = cacheService.get(cacheKey);
  if (cachedData) {
    logger.info(`Reverse geocode cache hit for: ${latitude}, ${longitude}`);
    return cachedData;
  }

  const params = new URLSearchParams({
    lat: latitude.toString(),
    lon: longitude.toString(),
    format: 'jsonv2',
    addressdetails: '1',
    zoom: '16'
  });

  const url = `${config.nominatimBaseUrl}/reverse?${params.toString()}`;
  logger.info(`Proxying reverse geocode: ${latitude}, ${longitude}`);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), NOMINATIM_TIMEOUT_MS);

    let response;
    try {
      response = await fetch(url, {
        signal: controller.signal,
        headers: NOMINATIM_HEADERS
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (response.status === 429) {
      logger.warn('Nominatim rate limit hit (429) on reverse geocode.');
      const err = new Error('Geocoding service is temporarily rate-limited. Please wait a moment.');
      err.statusCode = 429;
      throw err;
    }

    if (response.status === 404) {
      // Nominatim returns 404 for coords with no matching address (ocean, etc.)
      return { display_name: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, address: {} };
    }

    if (!response.ok) {
      logger.warn(`Nominatim reverse returned HTTP ${response.status}`);
      const err = new Error(`Reverse geocoding service error (HTTP ${response.status})`);
      err.statusCode = response.status >= 500 ? 503 : 502;
      throw err;
    }

    const data = await response.json();

    if (!data || !data.display_name) {
      return { display_name: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, address: {} };
    }

    const result = {
      display_name: data.display_name,
      lat: data.lat,
      lon: data.lon,
      address: data.address || {}
    };

    logger.info(`Reverse geocode ${latitude},${longitude} → "${result.display_name.substring(0, 60)}..."`);
    cacheService.set(cacheKey, result, CACHE_TTL_MS);
    return result;

  } catch (error) {
    if (error.name === 'AbortError' || error.name === 'TimeoutError') {
      logger.warn(`Nominatim reverse timed out for: ${latitude}, ${longitude}`);
      // Return coordinate string as fallback instead of crashing
      return { display_name: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, address: {} };
    }
    if (error.statusCode) throw error;

    logger.error('Nominatim reverse unexpected error:', error.message);
    // Graceful fallback — don't crash just because reverse geocoding failed
    return { display_name: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, address: {} };
  }
}

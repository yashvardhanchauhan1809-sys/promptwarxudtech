import type {
  DecisionEvaluation,
  ExternalSourceCheck,
  GeminiExtractionResult,
  VerificationBreakdown,
  VerificationStatus,
} from '@sanket/shared';
import { config } from '../config/env.js';

export type FetchLike = typeof fetch;

interface VerificationInput {
  userDescription: string;
  manualLocation: string | null;
  coordinates: { latitude: number; longitude: number } | null;
  extraction: GeminiExtractionResult;
  decision: DecisionEvaluation;
  enableExternalVerification?: boolean;
  fetchImpl?: FetchLike;
}

const REQUEST_TIMEOUT_MS = 3500;

async function queryNominatimLocation(
  query: string,
  coordinates: { latitude: number; longitude: number } | null,
  fetchImpl: FetchLike,
): Promise<{ check: ExternalSourceCheck; resolvedCoords: { lat: number; lon: number } | null }> {
  const checkedAt = new Date().toISOString();
  const url = coordinates
    ? `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(coordinates.latitude))}&lon=${encodeURIComponent(String(coordinates.longitude))}`
    : `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`;

  try {
    const response = await fetchImpl(url, {
      headers: {
        'User-Agent': 'SANKET-AI-Community-Incident-Platform/1.0 (https://github.com/yashvardhanchauhan1809-sys/promptwarxudtech)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      return {
        resolvedCoords: coordinates ? { lat: coordinates.latitude, lon: coordinates.longitude } : null,
        check: {
          source_name: 'OpenStreetMap Nominatim Geocoder',
          source_url: 'https://nominatim.openstreetmap.org/',
          status: 'unavailable',
          summary: `Geocoding service returned HTTP ${response.status}; location remains user-reported only.`,
          checked_at: checkedAt,
        },
      };
    }

    const payload = (await response.json()) as unknown;

    if (coordinates && payload && typeof payload === 'object' && 'display_name' in payload) {
      const displayName = String((payload as { display_name?: unknown }).display_name ?? '');
      return {
        resolvedCoords: { lat: coordinates.latitude, lon: coordinates.longitude },
        check: {
          source_name: 'OpenStreetMap Nominatim Reverse Geocoder',
          source_url: `https://www.openstreetmap.org/?mlat=${coordinates.latitude}&mlon=${coordinates.longitude}#map=16/${coordinates.latitude}/${coordinates.longitude}`,
          status: displayName ? 'verified' : 'unverified',
          summary: displayName
            ? `Coordinates matched OpenStreetMap address: ${displayName}`
            : 'Coordinates did not match a named OpenStreetMap feature.',
          checked_at: checkedAt,
          evidence: { display_name: displayName || null },
        },
      };
    }

    if (Array.isArray(payload) && payload.length > 0) {
      const first = payload[0] as { display_name?: string; lat?: string; lon?: string };
      const lat = Number(first.lat);
      const lon = Number(first.lon);
      const validCoords = Number.isFinite(lat) && Number.isFinite(lon);
      return {
        resolvedCoords: validCoords ? { lat, lon } : null,
        check: {
          source_name: 'OpenStreetMap Nominatim Geocoder',
          source_url: validCoords
            ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`
            : 'https://nominatim.openstreetmap.org/',
          status: 'verified',
          summary: `Location string matched OpenStreetMap record: ${first.display_name ?? query}`,
          checked_at: checkedAt,
          evidence: {
            matched_place: first.display_name ?? null,
            latitude: validCoords ? lat : null,
            longitude: validCoords ? lon : null,
          },
        },
      };
    }

    return {
      resolvedCoords: coordinates ? { lat: coordinates.latitude, lon: coordinates.longitude } : null,
      check: {
        source_name: 'OpenStreetMap Nominatim Geocoder',
        source_url: 'https://nominatim.openstreetmap.org/',
        status: 'unverified',
        summary: `No matching geographic entry found for "${query}". Location remains unverified.`,
        checked_at: checkedAt,
      },
    };
  } catch {
    return {
      resolvedCoords: coordinates ? { lat: coordinates.latitude, lon: coordinates.longitude } : null,
      check: {
        source_name: 'OpenStreetMap Nominatim Geocoder',
        source_url: 'https://nominatim.openstreetmap.org/',
        status: 'unavailable',
        summary: 'External geocoding check timed out or could not reach OpenStreetMap; location remains user-reported only.',
        checked_at: checkedAt,
      },
    };
  }
}

async function queryOpenMeteoWeather(
  coords: { lat: number; lon: number },
  fetchImpl: FetchLike,
): Promise<ExternalSourceCheck> {
  const checkedAt = new Date().toISOString();
  const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(coords.lat))}&longitude=${encodeURIComponent(String(coords.lon))}&current=temperature_2m,precipitation,rain,wind_speed_10m,weather_code`;

  try {
    const response = await fetchImpl(apiUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      return {
        source_name: 'Open-Meteo Current Weather API',
        source_url: 'https://open-meteo.com/',
        status: 'unavailable',
        summary: `Weather context service returned HTTP ${response.status}; weather conditions could not be checked.`,
        checked_at: checkedAt,
      };
    }

    const data = (await response.json()) as {
      current?: {
        temperature_2m?: number;
        precipitation?: number;
        rain?: number;
        wind_speed_10m?: number;
        weather_code?: number;
      };
    };

    if (!data.current) {
      return {
        source_name: 'Open-Meteo Current Weather API',
        source_url: 'https://open-meteo.com/',
        status: 'unavailable',
        summary: 'Open-Meteo response did not contain current weather telemetry.',
        checked_at: checkedAt,
      };
    }

    const temp = data.current.temperature_2m ?? null;
    const precip = data.current.precipitation ?? null;
    const wind = data.current.wind_speed_10m ?? null;

    return {
      source_name: 'Open-Meteo Current Weather API',
      source_url: `https://open-meteo.com/en/docs#latitude=${coords.lat}&longitude=${coords.lon}`,
      status: 'verified',
      summary: `Observed regional weather telemetry: Temp ${temp ?? 'N/A'}°C, Precipitation ${precip ?? 'N/A'} mm, Wind ${wind ?? 'N/A'} km/h.`,
      checked_at: checkedAt,
      evidence: {
        temperature_c: temp,
        precipitation_mm: precip,
        wind_kmh: wind,
      },
    };
  } catch {
    return {
      source_name: 'Open-Meteo Current Weather API',
      source_url: 'https://open-meteo.com/',
      status: 'unavailable',
      summary: 'Weather verification request timed out or could not reach Open-Meteo.',
      checked_at: checkedAt,
    };
  }
}

export async function runVerificationLayer(input: VerificationInput): Promise<VerificationBreakdown> {
  const enableExternal = input.enableExternalVerification ?? config.enableExternalVerification;
  const fetchImpl = input.fetchImpl ?? fetch;
  const checkedAt = new Date().toISOString();

  const userProvided: string[] = [];
  if (input.userDescription.trim()) {
    userProvided.push(...input.extraction.reported_facts);
    if (input.extraction.reported_facts.length === 0) {
      userProvided.push(`User report text: "${input.userDescription.trim().slice(0, 220)}"`);
    }
  }
  if (input.manualLocation) {
    userProvided.push(`User-supplied location: ${input.manualLocation}`);
  }
  if (input.coordinates) {
    userProvided.push(
      `User-supplied GPS coordinates: ${input.coordinates.latitude.toFixed(5)}, ${input.coordinates.longitude.toFixed(5)}`,
    );
  }

  const aiInferred = [...input.extraction.inferred_details];
  const unknownOrMissing = [...input.decision.missing_information_checks];
  const independentlyVerified: VerificationBreakdown['independently_verified'] = [];
  const externalChecks: ExternalSourceCheck[] = [];

  const locationQuery = input.manualLocation || input.extraction.location?.raw_text || null;

  if (!enableExternal) {
    externalChecks.push({
      source_name: 'External Open-Data Verification',
      source_url: 'https://nominatim.openstreetmap.org/',
      status: 'not_applicable',
      summary: 'External verification checks are disabled by server configuration (ENABLE_EXTERNAL_VERIFICATION=false).',
      checked_at: checkedAt,
    });
  } else if (!locationQuery && !input.coordinates) {
    externalChecks.push({
      source_name: 'OpenStreetMap Nominatim Geocoder',
      source_url: 'https://nominatim.openstreetmap.org/',
      status: 'not_applicable',
      summary: 'Skipped geocoding because no location text or GPS coordinates were supplied.',
      checked_at: checkedAt,
    });
  } else {
    const geo = await queryNominatimLocation(locationQuery ?? '', input.coordinates, fetchImpl);
    externalChecks.push(geo.check);
    if (geo.check.status === 'verified') {
      independentlyVerified.push({
        claim: geo.check.summary,
        source_name: geo.check.source_name,
        source_url: geo.check.source_url,
        checked_at: geo.check.checked_at,
      });
    }

    if (geo.resolvedCoords) {
      const weather = await queryOpenMeteoWeather(geo.resolvedCoords, fetchImpl);
      externalChecks.push(weather);
      if (weather.status === 'verified') {
        independentlyVerified.push({
          claim: weather.summary,
          source_name: weather.source_name,
          source_url: weather.source_url,
          checked_at: weather.checked_at,
        });
      }
    }
  }

  // Note clearly that actual on-ground occurrence cannot be verified by remote APIs alone.
  unknownOrMissing.push(
    'On-ground incident occurrence, responder dispatch, and casualty status are NOT verified by remote public APIs.',
  );

  let overallStatus: VerificationStatus = 'unverified';
  const hasVerifiedExternal = externalChecks.some((c) => c.status === 'verified');
  const allUnavailable =
    externalChecks.length > 0 && externalChecks.every((c) => c.status === 'unavailable');

  if (hasVerifiedExternal) {
    // Location/weather context was checked, while the core incident claim itself still requires field confirmation.
    overallStatus = 'partially_verified';
  } else if (allUnavailable) {
    overallStatus = 'unavailable';
  }

  return {
    overall_status: overallStatus,
    user_provided: userProvided,
    ai_inferred: aiInferred,
    independently_verified: independentlyVerified,
    unknown_or_missing: unknownOrMissing,
    external_checks: externalChecks,
  };
}

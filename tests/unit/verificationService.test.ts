import { describe, expect, it } from 'vitest';
import type { GeminiExtractionResult } from '@sanket/shared';
import { evaluateIncidentDecision } from '../../server/src/services/decisionEngine.js';
import { runVerificationLayer, type FetchLike } from '../../server/src/services/verificationService.js';

const sampleExtraction: GeminiExtractionResult = {
  incident_type: 'flooding_weather',
  summary: 'Underpass flooded with stalled bus.',
  location: {
    raw_text: 'Minto Bridge Underpass, New Delhi',
    normalized_area: 'New Delhi',
    landmark: 'Minto Bridge',
    latitude: null,
    longitude: null,
  },
  urgency: 'high',
  reported_facts: ['Knee-deep water in underpass', 'Bus stalled'],
  inferred_details: ['Drainage may be blocked'],
  missing_information: [],
  recommended_actions: ['Avoid entering floodwater.'],
  verification_status: 'unverified',
  confidence: 0.85,
};

describe('Information Verification Layer', () => {
  it('separates all four epistemic buckets and records verified external telemetry', async () => {
    const decision = evaluateIncidentDecision(sampleExtraction, {
      rawDescription: 'Underpass flooded after heavy rain',
      manualLocation: 'Minto Bridge Underpass, New Delhi',
      hasCoordinates: false,
      hasMediaAttachments: false,
    });

    const mockFetch: FetchLike = async (input) => {
      const url = String(input);
      if (url.includes('nominatim.openstreetmap.org')) {
        return new Response(
          JSON.stringify([
            {
              display_name: 'Minto Bridge, New Delhi, Delhi, India',
              lat: '28.6315',
              lon: '77.2249',
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({
          current: {
            temperature_2m: 26.4,
            precipitation: 12.2,
            wind_speed_10m: 18.5,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    };

    const result = await runVerificationLayer({
      userDescription: 'Underpass flooded after heavy rain',
      manualLocation: 'Minto Bridge Underpass, New Delhi',
      coordinates: null,
      extraction: sampleExtraction,
      decision,
      enableExternalVerification: true,
      fetchImpl: mockFetch,
    });

    expect(result.overall_status).toBe('partially_verified');
    expect(result.user_provided).toContain('Knee-deep water in underpass');
    expect(result.ai_inferred).toContain('Drainage may be blocked');
    expect(result.independently_verified.length).toBe(2);
    expect(result.independently_verified[0]?.source_url).toContain('openstreetmap.org');
    expect(result.unknown_or_missing.some((u) => /NOT verified/i.test(u))).toBe(true);
  });

  it('handles unreachable external sources honestly as unavailable', async () => {
    const decision = evaluateIncidentDecision(sampleExtraction, {
      rawDescription: 'Flooding reported',
      manualLocation: 'Minto Bridge',
      hasCoordinates: false,
      hasMediaAttachments: false,
    });

    const failingFetch: FetchLike = async () => {
      throw new Error('Network unreachable');
    };

    const result = await runVerificationLayer({
      userDescription: 'Flooding reported',
      manualLocation: 'Minto Bridge',
      coordinates: null,
      extraction: sampleExtraction,
      decision,
      enableExternalVerification: true,
      fetchImpl: failingFetch,
    });

    expect(result.overall_status).toBe('unavailable');
    expect(result.independently_verified.length).toBe(0);
    expect(result.external_checks[0]?.status).toBe('unavailable');
  });
});

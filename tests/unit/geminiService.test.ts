import { describe, expect, it } from 'vitest';
import {
  analyzeWithGemini,
  buildGeminiPromptParts,
  parseAndValidateGeminiResponse,
  type GeminiClientLike,
} from '../../server/src/services/geminiService.js';

describe('Gemini AI Service & Response Schema Validation', () => {
  it('fails explicitly when GEMINI_API_KEY is missing', async () => {
    await expect(
      analyzeWithGemini(
        {
          description: 'Road accident near flyover ramp',
          files: [],
        },
        { apiKey: '' },
      ),
    ).rejects.toMatchObject({
      statusCode: 503,
      code: 'GEMINI_NOT_CONFIGURED',
    });
  });

  it('parses valid structured JSON and forces verification_status to unverified', () => {
    const raw = JSON.stringify({
      incident_type: 'road_accident',
      summary: 'Two motorbikes collided near flyover exit ramp.',
      location: {
        raw_text: 'Outer Ring Road Flyover',
        normalized_area: 'Bengaluru',
        landmark: 'Flyover Exit',
        latitude: null,
        longitude: null,
      },
      urgency: 'high',
      reported_facts: ['Two motorbikes collided'],
      inferred_details: ['Traffic congestion likely increasing'],
      missing_information: ['Number of injured riders'],
      recommended_actions: ['Call 112 and stay clear of oncoming traffic'],
      verification_status: 'verified', // Model must not self-certify
      confidence: 0.84,
    });

    const parsed = parseAndValidateGeminiResponse(raw);
    expect(parsed.incident_type).toBe('road_accident');
    expect(parsed.verification_status).toBe('unverified');
    expect(parsed.confidence).toBe(0.84);
  });

  it('rejects malformed JSON and schema violations', () => {
    expect(() => parseAndValidateGeminiResponse('{not valid json')).toThrow(/not valid JSON/i);
    expect(() =>
      parseAndValidateGeminiResponse(JSON.stringify({ incident_type: 'invalid_cat' })),
    ).toThrow(/schema validation/i);
  });

  it('builds multimodal parts for text and image attachments', () => {
    const parts = buildGeminiPromptParts({
      description: 'Transformer sparking near market',
      manualLocation: 'Sector 18, Noida',
      usedVoiceInput: true,
      files: [
        {
          originalname: 'pole.png',
          mimetype: 'image/png',
          size: 8,
          buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        },
      ],
    });

    expect(parts.length).toBe(2);
    expect(String(parts[0]?.text)).toContain('speech-to-text');
    expect(parts[1]).toHaveProperty('inlineData.mimeType', 'image/png');
  });

  it('maps invalid credential errors safely without leaking secrets', async () => {
    const fakeFailingClient: GeminiClientLike = {
      models: {
        async generateContent() {
          const err = new Error('API key not valid. Please pass a valid API key.');
          (err as Error & { status?: number }).status = 403;
          throw err;
        },
      },
    };

    await expect(
      analyzeWithGemini(
        { description: 'Smoke from substation', files: [] },
        { apiKey: 'test-key', client: fakeFailingClient },
      ),
    ).rejects.toMatchObject({
      statusCode: 503,
      code: 'GEMINI_AUTH_ERROR',
    });
  });
});

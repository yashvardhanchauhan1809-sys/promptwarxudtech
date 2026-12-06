import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GeminiExtractionResult } from '@sanket/shared';
import { createApp } from '../../server/src/app.js';
import { IncidentStore } from '../../server/src/services/incidentStore.js';
import { runVerificationLayer } from '../../server/src/services/verificationService.js';

describe('SANKET AI Express API Integration Workflow', () => {
  let store: IncidentStore;

  beforeEach(() => {
    store = new IncidentStore();
  });

  it('serves health diagnostics on GET /api/health', async () => {
    const app = createApp({ store, serveClient: false });
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      service: 'sanket-ai',
      gemini: {
        model: expect.any(String),
      },
    });
  });

  it('rejects empty POST /api/incidents/analyze and spoofed file uploads', async () => {
    const app = createApp({ store, serveClient: false });

    const emptyRes = await request(app).post('/api/incidents/analyze').send({});
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.error.code).toBe('EMPTY_INCIDENT_INPUT');

    const spoofedRes = await request(app)
      .post('/api/incidents/analyze')
      .field('description', 'Road crash photo attached')
      .attach('files', Buffer.from('MZ_FAKE_EXECUTABLE'), {
        filename: 'evil.png',
        contentType: 'image/png',
      });
    expect(spoofedRes.status).toBe(400);
    expect(spoofedRes.body.error.code).toBe('FILE_SIGNATURE_MISMATCH');
  });

  it('executes full analyze -> list -> get -> user correction (no duplicate AI call) -> report download', async () => {
    const fakeExtraction: GeminiExtractionResult = {
      incident_type: 'road_accident',
      summary: 'Two-wheeler collided with delivery van at junction.',
      location: {
        raw_text: 'Silk Board Junction, Bengaluru',
        normalized_area: 'Bengaluru',
        landmark: 'Silk Board',
        latitude: null,
        longitude: null,
      },
      urgency: 'medium',
      reported_facts: ['Two-wheeler collided with van', 'Rider sitting on roadside'],
      inferred_details: ['Possible ankle injury'],
      missing_information: ['Whether ambulance has been called'],
      recommended_actions: ['Call 112 and keep traffic clear from a safe shoulder.'],
      verification_status: 'unverified',
      confidence: 0.87,
    };

    const analyzeSpy = vi.fn(async () => ({
      extraction: fakeExtraction,
      modelUsed: 'gemini-3.8-flash',
    }));

    const verifyFn: typeof runVerificationLayer = async (input) =>
      runVerificationLayer({
        ...input,
        enableExternalVerification: false,
      });

    const app = createApp({
      store,
      analyzeFn: analyzeSpy,
      verifyFn,
      serveClient: false,
    });

    // 1. Analyze incident
    const createRes = await request(app)
      .post('/api/incidents/analyze')
      .field('description', 'Two-wheeler crashed with delivery van at Silk Board just now')
      .field('manual_location', 'Silk Board Junction, Bengaluru');

    expect(createRes.status).toBe(201);
    expect(analyzeSpy).toHaveBeenCalledTimes(1);
    const createdId = createRes.body.incident.id as string;
    expect(createdId).toMatch(/^inc_/);

    // 2. List & Get incident
    const listRes = await request(app).get('/api/incidents');
    expect(listRes.status).toBe(200);
    expect(listRes.body.count).toBe(1);

    const getRes = await request(app).get(`/api/incidents/${createdId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.incident.id).toBe(createdId);

    // 3. Apply human correction WITHOUT calling Gemini again
    const patchRes = await request(app)
      .patch(`/api/incidents/${createdId}`)
      .send({
        urgency: 'high',
        summary: 'Two-wheeler and van collision with confirmed rider injury.',
        note: 'Confirmed leg injury on scene',
      });

    expect(patchRes.status).toBe(200);
    expect(analyzeSpy).toHaveBeenCalledTimes(1); // Zero extra Gemini API calls!
    expect(patchRes.body.incident.decision.final_urgency).toBe('high');
    expect(patchRes.body.incident.provenance.user_corrected).toBe(true);

    // 4. Download Markdown & JSON reports
    const mdRes = await request(app).get(`/api/incidents/${createdId}/report?format=markdown`);
    expect(mdRes.status).toBe(200);
    expect(mdRes.headers['content-type']).toContain('text/markdown');
    expect(mdRes.text).toContain('confirmed rider injury');

    const jsonRes = await request(app).get(`/api/incidents/${createdId}/report?format=json`);
    expect(jsonRes.status).toBe(200);
    expect(jsonRes.headers['content-type']).toContain('application/json');

    // 5. Unknown API route returns clean JSON 404
    const notFoundRes = await request(app).get('/api/unknown-endpoint');
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.error.code).toBe('API_ROUTE_NOT_FOUND');
  });
});

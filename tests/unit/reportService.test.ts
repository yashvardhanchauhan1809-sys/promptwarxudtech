import { describe, expect, it } from 'vitest';
import type { IncidentRecord } from '@sanket/shared';
import { generateMarkdownReport } from '../../server/src/services/reportService.js';

describe('Report Generation Service', () => {
  it('generates structured Markdown with epistemic sections and safety disclaimer', () => {
    const sampleRecord: IncidentRecord = {
      id: 'inc_12345678',
      created_at: '2026-12-06T12:00:00.000Z',
      updated_at: '2026-12-06T12:00:00.000Z',
      input: {
        description: 'Road cave-in near metro pillar 42',
        manual_location: 'MG Road, Pune',
        coordinates: null,
        context_notes: null,
        modalities_used: ['text', 'location'],
        attachments: [],
      },
      extraction: {
        incident_type: 'infrastructure',
        summary: '4-foot road cave-in exposing water pipe.',
        location: {
          raw_text: 'MG Road, Pune',
          normalized_area: 'Pune',
          landmark: 'Metro Pillar 42',
          latitude: null,
          longitude: null,
        },
        urgency: 'high',
        reported_facts: ['Road surface caved in near metro pillar 42'],
        inferred_details: ['Subsurface water main leak likely undermining asphalt'],
        missing_information: ['Whether traffic lane is barricaded'],
        recommended_actions: ['Alert municipal engineering desk from sidewalk'],
        verification_status: 'unverified',
        confidence: 0.81,
      },
      decision: {
        final_incident_type: 'infrastructure',
        final_urgency: 'high',
        classification_source: 'gemini_confirmed',
        triggered_rules: [
          {
            rule_id: 'CAT-ALIGNED',
            title: 'Category Confirmed',
            reason: 'Matches infrastructure taxonomy',
            impact: 'Maintained classification',
          },
        ],
        action_explanations: [
          {
            action: 'Alert municipal engineering desk from sidewalk',
            why: 'Avoids proximity to unstable road edge.',
            safe_for_civilians: true,
          },
        ],
        missing_information_checks: ['Whether traffic lane is barricaded'],
        filtered_unsafe_instructions: [],
        emergency_contacts: [
          {
            label: 'National Emergency Helpline (India)',
            number: '112',
            scope: 'Immediate Hazard Dispatch',
            note: 'Call if collapse expands.',
          },
        ],
        safety_notices: [],
        authority_disclaimer: 'SANKET AI does NOT contact emergency responders on your behalf.',
      },
      verification: {
        overall_status: 'unverified',
        user_provided: ['Road surface caved in near metro pillar 42'],
        ai_inferred: ['Subsurface water main leak likely undermining asphalt'],
        independently_verified: [],
        unknown_or_missing: ['Whether traffic lane is barricaded'],
        external_checks: [],
      },
      provenance: {
        ai_provider: 'google-genai',
        model_used: 'gemini-3.8-flash',
        processing_ms: 420,
        user_corrected: false,
        correction_history: [],
      },
    };

    const markdown = generateMarkdownReport(sampleRecord);
    expect(markdown).toContain('# SANKET AI — Community Incident Coordination Report');
    expect(markdown).toContain('### 3.1 User-Provided Facts');
    expect(markdown).toContain('### 3.2 AI-Inferred Details');
    expect(markdown).toContain('SANKET AI does NOT contact emergency responders');
    expect(markdown).toContain('inc_12345678');
  });
});

import { describe, expect, it } from 'vitest';
import type { GeminiExtractionResult } from '@sanket/shared';
import { evaluateIncidentDecision } from '../../server/src/services/decisionEngine.js';

function makeBaseExtraction(overrides: Partial<GeminiExtractionResult> = {}): GeminiExtractionResult {
  return {
    incident_type: 'other',
    summary: 'Transformer pole sparking with thick smoke near shops.',
    location: null,
    urgency: 'low',
    reported_facts: ['Loud bangs from transformer pole', 'Thick black smoke'],
    inferred_details: ['Possible electrical short circuit'],
    missing_information: [],
    recommended_actions: [
      'Move bystanders upwind away from smoke.',
      'Touch the downed power line to move it off the road.',
      'Authorities have been contacted and are on the way.',
    ],
    verification_status: 'unverified',
    confidence: 0.72,
    ...overrides,
  };
}

describe('Contextual Deterministic Decision Engine', () => {
  it('reclassifies "other" using domain rules and escalates urgency on hazard signals', () => {
    const decision = evaluateIncidentDecision(makeBaseExtraction(), {
      rawDescription: 'Transformer sparking and gas leak smell near market gate',
      manualLocation: null,
      hasCoordinates: false,
      hasMediaAttachments: false,
    });

    expect(decision.final_incident_type).toBe('fire_safety');
    expect(decision.classification_source).toBe('deterministic_override');
    expect(decision.final_urgency).toBe('critical');
    expect(decision.missing_information_checks).toContain(
      'Exact street address, landmark, or GPS coordinates',
    );
  });

  it('filters dangerous rescue instructions and false authority claims', () => {
    const decision = evaluateIncidentDecision(makeBaseExtraction({ incident_type: 'fire_safety' }), {
      rawDescription: 'Smoke from building',
      manualLocation: 'Main Street',
      hasCoordinates: false,
      hasMediaAttachments: true,
    });

    expect(decision.filtered_unsafe_instructions.length).toBe(2);
    expect(decision.action_explanations.map((a) => a.action)).toEqual([
      'Move bystanders upwind away from smoke.',
    ]);
    expect(decision.emergency_contacts.some((c) => c.number === '101')).toBe(true);
    expect(decision.authority_disclaimer).toMatch(/does NOT contact/i);
  });
});

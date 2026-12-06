import type { EmergencyContact, IncidentCategory, UrgencyLevel } from '../types/incident.js';

export const MAX_UPLOAD_FILES = 3;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB per file
export const MAX_TEXT_DESCRIPTION_LENGTH = 6000;

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'audio/webm',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'application/pdf',
  'text/plain',
] as const;

export const CATEGORY_LABELS: Record<IncidentCategory, string> = {
  road_accident: 'Road Accident & Traffic Hazard',
  fire_safety: 'Fire & Public Safety Incident',
  flooding_weather: 'Flooding & Severe Weather',
  infrastructure: 'Community Infrastructure Failure',
  public_service: 'Public Service & Civic Disruption',
  other: 'Other Community Incident',
};

export const URGENCY_LABELS: Record<UrgencyLevel, string> = {
  critical: 'Critical — Immediate Life/Safety Risk',
  high: 'High — Urgent Response Needed',
  medium: 'Medium — Coordinated Civic Attention',
  low: 'Low — Non-Urgent Maintenance / Advisory',
};

export const AUTHORITY_NON_DISPATCH_DISCLAIMER =
  'SANKET AI does NOT contact emergency responders or municipal authorities on your behalf, and never replaces professional emergency services. If anyone is in immediate danger, contact emergency services directly.';

export const EMERGENCY_CONTACTS_BY_CATEGORY: Record<IncidentCategory, EmergencyContact[]> = {
  road_accident: [
    {
      label: 'National Emergency Helpline (India)',
      number: '112',
      scope: 'Police, Fire & Ambulance Unified Dispatch',
      note: 'Call immediately if anyone is injured, trapped, or traffic poses an active collision risk.',
    },
    {
      label: 'Ambulance / Medical Emergency',
      number: '108',
      scope: 'Emergency Medical Services',
      note: 'Share exact landmark and number of injured persons if known.',
    },
    {
      label: 'Highway Accident Helpline',
      number: '1033',
      scope: 'National Highways Authority Emergency',
      note: 'Applicable for incidents on national highways and expressways.',
    },
  ],
  fire_safety: [
    {
      label: 'Fire & Rescue Services',
      number: '101',
      scope: 'Fire Brigade',
      note: 'Evacuate immediately and report fire location from a safe distance.',
    },
    {
      label: 'National Emergency Helpline (India)',
      number: '112',
      scope: 'Unified Emergency Dispatch',
      note: 'Use when multiple hazards (smoke, trapped occupants, gas leak) are present.',
    },
    {
      label: 'Police Control Room',
      number: '100',
      scope: 'Public Safety & Crowd Perimeter',
      note: 'For public safety cordoning or hazardous material threats.',
    },
  ],
  flooding_weather: [
    {
      label: 'Disaster Management Helpline',
      number: '1077',
      scope: 'District Emergency Operations Center',
      note: 'Report severe waterlogging, rising water levels, or stranded residents.',
    },
    {
      label: 'State Disaster Helpline / NDRF Control',
      number: '1070',
      scope: 'State Disaster Relief',
      note: 'For large-scale flood rescues and relief coordination.',
    },
    {
      label: 'National Emergency Helpline (India)',
      number: '112',
      scope: 'Unified Emergency Dispatch',
      note: 'Call immediately if water is entering homes or electrical hazards are exposed.',
    },
  ],
  infrastructure: [
    {
      label: 'National Emergency Helpline (India)',
      number: '112',
      scope: 'Immediate Hazard Dispatch',
      note: 'Call if downed power lines, gas smells, or structural collapse pose imminent danger.',
    },
    {
      label: 'Local Municipal / Civic Helpline',
      number: 'Local 311 / Civic Portal',
      scope: 'Municipal Engineering & Utilities',
      note: 'Log structured report with exact street landmark and hazard photo for repair dispatch.',
    },
  ],
  public_service: [
    {
      label: 'National Emergency Helpline (India)',
      number: '112',
      scope: 'Urgent Public Safety Support',
      note: 'Use only if disruption threatens vulnerable individuals or medical access.',
    },
    {
      label: 'Civic Grievance & Utility Desk',
      number: 'Local Municipal / 1912 (Electricity)',
      scope: 'Utility & Public Service Outage',
      note: 'Use 1912 for electricity distribution outages in supported regions.',
    },
  ],
  other: [
    {
      label: 'National Emergency Helpline (India)',
      number: '112',
      scope: 'Unified Emergency Services',
      note: 'Universal toll-free emergency number across India.',
    },
    {
      label: 'Police Helpline',
      number: '100',
      scope: 'Law & Order / Public Assistance',
      note: 'For immediate public safety assistance.',
    },
  ],
};

export interface SampleScenarioPreset {
  id: string;
  label: string;
  category: IncidentCategory;
  description: string;
  manual_location: string;
  context_notes: string;
}

/**
 * Sample input templates for evaluating multimodal/unstructured parsing in the workspace.
 * These are strictly user-selectable test inputs, never fabricated live incidents.
 */
export const SAMPLE_SCENARIO_PRESETS: SampleScenarioPreset[] = [
  {
    id: 'road-crash',
    label: 'Highway Multi-Vehicle Collision',
    category: 'road_accident',
    description:
      'Two motorbikes and a delivery van collided near the flyover exit ramp just now. One rider is on the ground holding his leg, fuel might be leaking from one bike, and evening traffic is backing up fast.',
    manual_location: 'Outer Ring Road Flyover Exit, Bengaluru',
    context_notes: 'Heavy evening traffic; rain starting.',
  },
  {
    id: 'transformer-fire',
    label: 'Electrical Transformer Sparking & Smoke',
    category: 'fire_safety',
    description:
      'Loud bangs from the roadside transformer pole outside Gate 2. Thick black smoke and sparks are falling near parked scooters and a small tea stall.',
    manual_location: 'Sector 18 Market Gate 2, Noida',
    context_notes: 'Crowded pedestrian lane near market shops.',
  },
  {
    id: 'monsoon-flooding',
    label: 'Underpass Waterlogging & Stranded Bus',
    category: 'flooding_weather',
    description:
      'Knee-deep muddy water has filled the railway underpass after 90 minutes of cloudburst rain. A city bus has stalled halfway through and cars are trying to reverse in low visibility.',
    manual_location: 'Minto Bridge Underpass, New Delhi',
    context_notes: 'Continuous rainfall advisory in effect.',
  },
  {
    id: 'sinkhole-infra',
    label: 'Road Cave-In Near Water Main',
    category: 'infrastructure',
    description:
      'A 4-foot wide section of asphalt caved in this morning near the corner manhole, exposing a leaking water pipe. No barriers or warning cones are placed yet.',
    manual_location: 'MG Road Junction near Metro Pillar 42, Pune',
    context_notes: 'School bus route operates here in the morning.',
  },
];

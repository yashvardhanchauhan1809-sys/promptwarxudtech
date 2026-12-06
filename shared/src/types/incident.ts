/**
 * Supported community incident categories aligned with SANKET AI's mission.
 */
export type IncidentCategory =
  | 'road_accident'
  | 'fire_safety'
  | 'flooding_weather'
  | 'infrastructure'
  | 'public_service'
  | 'other';

/**
 * Deterministic urgency levels used across extraction and decision rules.
 */
export type UrgencyLevel = 'critical' | 'high' | 'medium' | 'low';

/**
 * Honest verification status across AI extraction and external verification layers.
 */
export type VerificationStatus =
  | 'unverified'
  | 'partially_verified'
  | 'verified'
  | 'unavailable';

export interface StructuredLocation {
  raw_text: string;
  normalized_area: string | null;
  landmark: string | null;
  latitude: number | null;
  longitude: number | null;
}

/**
 * Exact structured schema extracted by the Gemini backend service.
 * Keeps reported facts, AI inferences, and missing information strictly separate.
 */
export interface GeminiExtractionResult {
  incident_type: IncidentCategory;
  summary: string;
  location: StructuredLocation | null;
  urgency: UrgencyLevel;
  reported_facts: string[];
  inferred_details: string[];
  missing_information: string[];
  recommended_actions: string[];
  verification_status: VerificationStatus;
  confidence: number | null;
}

export interface DecisionRuleMatch {
  rule_id: string;
  title: string;
  reason: string;
  impact: string;
}

export interface EmergencyContact {
  label: string;
  number: string;
  scope: string;
  note: string;
}

export interface SafetyNotice {
  level: 'critical' | 'caution' | 'info';
  message: string;
}

export interface FilteredInstruction {
  original: string;
  reason: string;
}

/**
 * Deterministic decision engine evaluation layered on top of Gemini's extraction.
 */
export interface DecisionEvaluation {
  final_incident_type: IncidentCategory;
  final_urgency: UrgencyLevel;
  classification_source: 'gemini_confirmed' | 'deterministic_override' | 'user_corrected';
  triggered_rules: DecisionRuleMatch[];
  action_explanations: Array<{
    action: string;
    why: string;
    safe_for_civilians: boolean;
  }>;
  missing_information_checks: string[];
  filtered_unsafe_instructions: FilteredInstruction[];
  emergency_contacts: EmergencyContact[];
  safety_notices: SafetyNotice[];
  authority_disclaimer: string;
}

export interface ExternalSourceCheck {
  source_name: string;
  source_url: string;
  status: 'verified' | 'unverified' | 'unavailable' | 'not_applicable';
  summary: string;
  checked_at: string;
  evidence?: Record<string, string | number | boolean | null>;
}

/**
 * Dedicated four-bucket epistemic verification breakdown.
 */
export interface VerificationBreakdown {
  overall_status: VerificationStatus;
  user_provided: string[];
  ai_inferred: string[];
  independently_verified: Array<{
    claim: string;
    source_name: string;
    source_url: string;
    checked_at: string;
  }>;
  unknown_or_missing: string[];
  external_checks: ExternalSourceCheck[];
}

export type InputModality = 'text' | 'voice' | 'image' | 'document' | 'audio' | 'location';

export interface AttachmentMetadata {
  filename: string;
  mime_type: string;
  size_bytes: number;
  modality: 'image' | 'audio' | 'document';
}

export interface CorrectionEntry {
  edited_at: string;
  fields_changed: string[];
  note?: string;
}

export interface IncidentRecord {
  id: string;
  created_at: string;
  updated_at: string;
  input: {
    description: string;
    manual_location: string | null;
    coordinates: { latitude: number; longitude: number } | null;
    context_notes: string | null;
    modalities_used: InputModality[];
    attachments: AttachmentMetadata[];
  };
  extraction: GeminiExtractionResult;
  decision: DecisionEvaluation;
  verification: VerificationBreakdown;
  provenance: {
    ai_provider: 'google-genai';
    model_used: string;
    processing_ms: number;
    user_corrected: boolean;
    correction_history: CorrectionEntry[];
  };
}

export interface AnalyzeIncidentPayload {
  description: string;
  manual_location?: string;
  latitude?: number;
  longitude?: number;
  context_notes?: string;
  used_voice_input?: boolean;
}

export interface IncidentCorrectionPayload {
  incident_type?: IncidentCategory;
  urgency?: UrgencyLevel;
  summary?: string;
  manual_location?: string | null;
  reported_facts?: string[];
  note?: string;
}

export interface ApiHealthResponse {
  status: 'ok' | 'degraded';
  service: 'sanket-ai';
  timestamp: string;
  environment: string;
  uptime_seconds: number;
  gemini: {
    configured: boolean;
    model: string;
    status: 'ready' | 'missing_api_key';
  };
  external_verification_enabled: boolean;
}

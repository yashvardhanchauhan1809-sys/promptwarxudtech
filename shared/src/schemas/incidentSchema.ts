import { z } from 'zod';

export const INCIDENT_CATEGORIES = [
  'road_accident',
  'fire_safety',
  'flooding_weather',
  'infrastructure',
  'public_service',
  'other',
] as const;

export const URGENCY_LEVELS = ['critical', 'high', 'medium', 'low'] as const;

export const VERIFICATION_STATUSES = [
  'unverified',
  'partially_verified',
  'verified',
  'unavailable',
] as const;

export const StructuredLocationSchema = z.object({
  raw_text: z.string().trim().min(1).max(300),
  normalized_area: z.string().trim().max(200).nullable().default(null),
  landmark: z.string().trim().max(200).nullable().default(null),
  latitude: z.number().min(-90).max(90).nullable().default(null),
  longitude: z.number().min(-180).max(180).nullable().default(null),
});

export const GeminiExtractionSchema = z.object({
  incident_type: z.enum(INCIDENT_CATEGORIES),
  summary: z.string().trim().min(5).max(1200),
  location: StructuredLocationSchema.nullable().default(null),
  urgency: z.enum(URGENCY_LEVELS),
  reported_facts: z.array(z.string().trim().min(1).max(400)).max(20).default([]),
  inferred_details: z.array(z.string().trim().min(1).max(400)).max(20).default([]),
  missing_information: z.array(z.string().trim().min(1).max(400)).max(20).default([]),
  recommended_actions: z.array(z.string().trim().min(1).max(400)).max(15).default([]),
  verification_status: z.enum(VERIFICATION_STATUSES).default('unverified'),
  confidence: z.number().min(0).max(1).nullable().default(null),
});

export const AnalyzeIncidentRequestSchema = z
  .object({
    description: z
      .string()
      .trim()
      .max(6000, 'Incident description must not exceed 6000 characters.')
      .default(''),
    manual_location: z
      .string()
      .trim()
      .max(300, 'Location text must not exceed 300 characters.')
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    context_notes: z
      .string()
      .trim()
      .max(1500, 'Context notes must not exceed 1500 characters.')
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
    used_voice_input: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .optional()
      .transform((val) => val === true || val === 'true'),
  })
  .refine(
    (data) =>
      (data.latitude === undefined && data.longitude === undefined) ||
      (data.latitude !== undefined && data.longitude !== undefined),
    {
      message: 'Both latitude and longitude must be provided together.',
      path: ['latitude'],
    },
  );

export const IncidentCorrectionSchema = z
  .object({
    incident_type: z.enum(INCIDENT_CATEGORIES).optional(),
    urgency: z.enum(URGENCY_LEVELS).optional(),
    summary: z.string().trim().min(5).max(1200).optional(),
    manual_location: z.string().trim().max(300).nullable().optional(),
    reported_facts: z.array(z.string().trim().min(1).max(400)).max(20).optional(),
    note: z.string().trim().max(400).optional(),
  })
  .refine(
    (data) =>
      data.incident_type !== undefined ||
      data.urgency !== undefined ||
      data.summary !== undefined ||
      data.manual_location !== undefined ||
      data.reported_facts !== undefined,
    {
      message: 'At least one field must be provided to apply a correction.',
    },
  );

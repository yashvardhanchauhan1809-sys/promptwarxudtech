import {
  AnalyzeIncidentRequestSchema,
  IncidentCorrectionSchema,
  type AnalyzeIncidentPayload,
  type IncidentCorrectionPayload,
} from '@sanket/shared';
import { AppError } from '../utils/errors.js';

export function validateAnalyzeInput(
  rawBody: unknown,
  fileCount: number,
): AnalyzeIncidentPayload {
  const parsed = AnalyzeIncidentRequestSchema.parse(rawBody ?? {});
  const descriptionLength = parsed.description.trim().length;

  if (descriptionLength === 0 && fileCount === 0) {
    throw new AppError(
      'Please provide an incident description, voice transcript, or at least one image/audio/document attachment.',
      400,
      'EMPTY_INCIDENT_INPUT',
      true,
    );
  }

  if (descriptionLength > 0 && descriptionLength < 10 && fileCount === 0) {
    throw new AppError(
      'Please describe the incident in at least 10 characters (or attach supporting media) so SANKET AI can analyze it reliably.',
      400,
      'INSUFFICIENT_DESCRIPTION',
      true,
    );
  }

  return parsed;
}

export function validateCorrectionInput(rawBody: unknown): IncidentCorrectionPayload {
  return IncidentCorrectionSchema.parse(rawBody ?? {});
}

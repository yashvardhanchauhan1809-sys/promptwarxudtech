import { GoogleGenAI, Type, type Schema } from '@google/genai';
import {
  GeminiExtractionSchema,
  INCIDENT_CATEGORIES,
  URGENCY_LEVELS,
  VERIFICATION_STATUSES,
  type GeminiExtractionResult,
} from '@sanket/shared';
import { config } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export interface UploadedEvidenceFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface GeminiAnalysisRequest {
  description: string;
  manualLocation?: string;
  latitude?: number;
  longitude?: number;
  contextNotes?: string;
  usedVoiceInput?: boolean;
  files: UploadedEvidenceFile[];
}

export interface GeminiClientLike {
  models: {
    generateContent(params: {
      model: string;
      contents: unknown;
      config?: unknown;
    }): Promise<{ text?: string }>;
  };
}

const EXTRACTION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    incident_type: {
      type: Type.STRING,
      enum: [...INCIDENT_CATEGORIES],
      description: 'Primary community incident category.',
    },
    summary: {
      type: Type.STRING,
      description: 'Concise factual summary of the incident without exaggerating or inventing facts.',
    },
    location: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        raw_text: { type: Type.STRING },
        normalized_area: { type: Type.STRING, nullable: true },
        landmark: { type: Type.STRING, nullable: true },
        latitude: { type: Type.NUMBER, nullable: true },
        longitude: { type: Type.NUMBER, nullable: true },
      },
      required: ['raw_text'],
    },
    urgency: {
      type: Type.STRING,
      enum: [...URGENCY_LEVELS],
      description: 'Urgency assessment based strictly on stated and observable risk.',
    },
    reported_facts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Only facts explicitly stated by the user or directly observable in uploaded media.',
    },
    inferred_details: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'AI inferences or hypotheses clearly distinguished from user-reported facts.',
    },
    missing_information: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Critical operational details that are missing or unclear.',
    },
    recommended_actions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Safe, non-hazardous civilian next steps and coordination actions.',
    },
    verification_status: {
      type: Type.STRING,
      enum: [...VERIFICATION_STATUSES],
      description: 'Always "unverified" or "partially_verified" prior to independent source checks.',
    },
    confidence: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Confidence score between 0 and 1, or null if input is too sparse.',
    },
  },
  required: [
    'incident_type',
    'summary',
    'location',
    'urgency',
    'reported_facts',
    'inferred_details',
    'missing_information',
    'recommended_actions',
    'verification_status',
    'confidence',
  ],
};

const SYSTEM_INSTRUCTION = [
  'You are SANKET AI, a community incident intelligence extractor.',
  'Convert messy, unstructured human reports (text, voice transcripts, images, audio, and documents) into structured JSON.',
  'STRICT EPISTEMIC RULES:',
  '1. Never treat assumptions or visual guesses as verified facts. Put explicitly stated or directly visible observations in "reported_facts". Put interpretations or likely causes in "inferred_details".',
  '2. Never invent locations, casualty counts, timestamps, or external citations. If unknown, list them in "missing_information" and set location to null if absent.',
  '3. Set "verification_status" to "unverified" because independent verification happens downstream.',
  '4. Never provide dangerous rescue instructions (such as entering burning buildings, touching downed power lines, moving spinal-injury victims, or driving through deep floodwater).',
  '5. Never claim authorities or emergency services have been contacted.',
].join('\n');

export function buildGeminiPromptParts(request: GeminiAnalysisRequest): Array<Record<string, unknown>> {
  const parts: Array<Record<string, unknown>> = [];

  const textSections = [
    'Analyze this community incident report and extract structured JSON matching the response schema.',
    request.description ? `User Description:\n${request.description}` : 'User Description: (none provided)',
    request.manualLocation ? `User-Supplied Location: ${request.manualLocation}` : 'User-Supplied Location: (not provided)',
    request.latitude !== undefined && request.longitude !== undefined
      ? `GPS Coordinates Provided: ${request.latitude}, ${request.longitude}`
      : 'GPS Coordinates Provided: (not provided)',
    request.contextNotes ? `Additional Context: ${request.contextNotes}` : null,
    request.usedVoiceInput ? 'Input Note: Description was captured via browser voice dictation and may contain speech-to-text errors.' : null,
  ].filter((section): section is string => Boolean(section));

  parts.push({ text: textSections.join('\n\n') });

  for (const file of request.files) {
    if (file.mimetype === 'text/plain') {
      const textContent = file.buffer.toString('utf8').slice(0, 12000);
      parts.push({
        text: `Attached Text Document (${file.originalname}):\n${textContent}`,
      });
    } else {
      parts.push({
        inlineData: {
          mimeType: file.mimetype,
          data: file.buffer.toString('base64'),
        },
      });
    }
  }

  return parts;
}

export function parseAndValidateGeminiResponse(rawText: string | undefined): GeminiExtractionResult {
  if (!rawText || !rawText.trim()) {
    throw new AppError(
      'Gemini returned an empty response while analyzing the incident.',
      502,
      'GEMINI_EMPTY_RESPONSE',
      true,
    );
  }

  const trimmed = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(trimmed);
  } catch {
    throw new AppError(
      'AI response was not valid JSON and could not be safely structured.',
      502,
      'GEMINI_INVALID_JSON',
      true,
    );
  }

  const validated = GeminiExtractionSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError(
      'AI response failed strict schema validation.',
      502,
      'GEMINI_SCHEMA_MISMATCH',
      true,
      validated.error.flatten(),
    );
  }

  // Enforce downstream epistemic hygiene: model cannot self-certify as externally verified.
  return {
    ...validated.data,
    verification_status: 'unverified',
  };
}

export function mapGeminiSdkError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  const message = error instanceof Error ? error.message : String(error);
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? Number((error as { status?: unknown }).status)
      : undefined;

  if (status === 401 || status === 403 || /api key|unauthorized|permission denied/i.test(message)) {
    return new AppError(
      'Gemini API authentication failed. Verify the server GEMINI_API_KEY configuration.',
      503,
      'GEMINI_AUTH_ERROR',
      true,
    );
  }

  if (status === 429 || /quota|rate limit|resource_exhausted/i.test(message)) {
    return new AppError(
      'Gemini API quota or rate limit exceeded. Please wait briefly and try again.',
      429,
      'GEMINI_RATE_LIMITED',
      true,
    );
  }

  if (status === 400 || /invalid argument|unsupported/i.test(message)) {
    return new AppError(
      'The submitted text or attachment could not be processed by the AI model.',
      400,
      'GEMINI_BAD_INPUT',
      true,
    );
  }

  return new AppError(
    'Unable to complete AI analysis at this time. Please retry shortly.',
    502,
    'GEMINI_UPSTREAM_ERROR',
    true,
  );
}

export async function analyzeWithGemini(
  request: GeminiAnalysisRequest,
  options?: {
    apiKey?: string;
    model?: string;
    client?: GeminiClientLike;
  },
): Promise<{ extraction: GeminiExtractionResult; modelUsed: string }> {
  const apiKey = options?.apiKey ?? config.geminiApiKey;
  const model = options?.model ?? config.geminiModel;

  if (!options?.client && !apiKey) {
    throw new AppError(
      'Gemini AI service is not configured on the server (missing GEMINI_API_KEY). Add GEMINI_API_KEY to your server environment to enable live multimodal analysis.',
      503,
      'GEMINI_NOT_CONFIGURED',
      true,
    );
  }

  const client: GeminiClientLike =
    options?.client ?? new GoogleGenAI({ apiKey });

  const parts = buildGeminiPromptParts(request);

  try {
    const response = await client.models.generateContent({
      model,
      contents: [{ role: 'user', parts }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: EXTRACTION_RESPONSE_SCHEMA,
        temperature: 0.1,
      },
    });

    const extraction = parseAndValidateGeminiResponse(response.text);
    return { extraction, modelUsed: model };
  } catch (error) {
    throw mapGeminiSdkError(error);
  }
}

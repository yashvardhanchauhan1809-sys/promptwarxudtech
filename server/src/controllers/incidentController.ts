import type { NextFunction, Request, Response } from 'express';
import type {
  AttachmentMetadata,
  InputModality,
  IncidentRecord,
} from '@sanket/shared';
import { analyzeWithGemini } from '../services/geminiService.js';
import { evaluateIncidentDecision } from '../services/decisionEngine.js';
import { runVerificationLayer } from '../services/verificationService.js';
import { incidentStore, type IncidentStore } from '../services/incidentStore.js';
import { generateMarkdownReport } from '../services/reportService.js';
import { sanitizeFilename, validateUploadedFiles } from '../middleware/upload.js';
import { validateAnalyzeInput, validateCorrectionInput } from '../validators/incidentValidator.js';
import { AppError } from '../utils/errors.js';

export interface IncidentControllerDeps {
  analyzeFn?: typeof analyzeWithGemini;
  verifyFn?: typeof runVerificationLayer;
  store?: IncidentStore;
}

function classifyFileModality(mimeType: string): AttachmentMetadata['modality'] {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('audio/')) return 'audio';
  return 'document';
}

export function createIncidentController(deps: IncidentControllerDeps = {}) {
  const analyzeFn = deps.analyzeFn ?? analyzeWithGemini;
  const verifyFn = deps.verifyFn ?? runVerificationLayer;
  const store = deps.store ?? incidentStore;

  return {
    async analyzeIncident(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const startedAt = Date.now();
        const files = Array.isArray(req.files) ? req.files : [];
        validateUploadedFiles(files);

        const input = validateAnalyzeInput(req.body, files.length);

        const coordinates =
          input.latitude !== undefined && input.longitude !== undefined
            ? { latitude: input.latitude, longitude: input.longitude }
            : null;

        const { extraction, modelUsed } = await analyzeFn({
          description: input.description,
          manualLocation: input.manual_location,
          latitude: coordinates?.latitude,
          longitude: coordinates?.longitude,
          contextNotes: input.context_notes,
          usedVoiceInput: input.used_voice_input,
          files: files.map((file) => ({
            originalname: sanitizeFilename(file.originalname),
            mimetype: file.mimetype,
            size: file.size,
            buffer: file.buffer,
          })),
        });

        const decision = evaluateIncidentDecision(extraction, {
          rawDescription: input.description,
          manualLocation: input.manual_location ?? null,
          hasCoordinates: Boolean(coordinates),
          hasMediaAttachments: files.length > 0,
        });

        const verification = await verifyFn({
          userDescription: input.description,
          manualLocation: input.manual_location ?? null,
          coordinates,
          extraction,
          decision,
        });

        const modalities = new Set<InputModality>();
        if (input.description.trim()) {
          modalities.add(input.used_voice_input ? 'voice' : 'text');
        }
        if (input.manual_location || coordinates) {
          modalities.add('location');
        }
        const attachments: AttachmentMetadata[] = files.map((file) => {
          const modality = classifyFileModality(file.mimetype);
          modalities.add(modality);
          return {
            filename: sanitizeFilename(file.originalname),
            mime_type: file.mimetype,
            size_bytes: file.size,
            modality,
          };
        });

        const record = store.create({
          input: {
            description: input.description,
            manual_location: input.manual_location ?? null,
            coordinates,
            context_notes: input.context_notes ?? null,
            modalities_used: Array.from(modalities),
            attachments,
          },
          extraction: {
            ...extraction,
            verification_status: verification.overall_status,
          },
          decision,
          verification,
          provenance: {
            ai_provider: 'google-genai',
            model_used: modelUsed,
            processing_ms: Date.now() - startedAt,
            user_corrected: false,
            correction_history: [],
          },
        });

        res.status(201).json({ incident: record });
      } catch (error) {
        next(error);
      }
    },

    listIncidents(_req: Request, res: Response): void {
      const incidents = store.list();
      res.json({ incidents, count: incidents.length });
    },

    getIncident(req: Request, res: Response, next: NextFunction): void {
      const id = String(req.params.id ?? '');
      const incident = store.getById(id);
      if (!incident) {
        next(new AppError(`Incident "${id}" was not found.`, 404, 'INCIDENT_NOT_FOUND', true));
        return;
      }
      res.json({ incident });
    },

    async correctIncident(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const id = String(req.params.id ?? '');
        const existing = store.getById(id);
        if (!existing) {
          throw new AppError(`Incident "${id}" was not found.`, 404, 'INCIDENT_NOT_FOUND', true);
        }

        const patch = validateCorrectionInput(req.body);
        const fieldsChanged: string[] = [];

        const updatedExtraction = { ...existing.extraction };
        let updatedManualLocation = existing.input.manual_location;

        if (patch.incident_type !== undefined && patch.incident_type !== existing.extraction.incident_type) {
          updatedExtraction.incident_type = patch.incident_type;
          fieldsChanged.push('incident_type');
        }
        if (patch.urgency !== undefined && patch.urgency !== existing.extraction.urgency) {
          updatedExtraction.urgency = patch.urgency;
          fieldsChanged.push('urgency');
        }
        if (patch.summary !== undefined && patch.summary !== existing.extraction.summary) {
          updatedExtraction.summary = patch.summary;
          fieldsChanged.push('summary');
        }
        if (patch.reported_facts !== undefined) {
          updatedExtraction.reported_facts = patch.reported_facts;
          fieldsChanged.push('reported_facts');
        }
        if (patch.manual_location !== undefined) {
          updatedManualLocation = patch.manual_location;
          updatedExtraction.location = patch.manual_location
            ? {
                raw_text: patch.manual_location,
                normalized_area: existing.extraction.location?.normalized_area ?? null,
                landmark: existing.extraction.location?.landmark ?? null,
                latitude: existing.input.coordinates?.latitude ?? null,
                longitude: existing.input.coordinates?.longitude ?? null,
              }
            : null;
          fieldsChanged.push('manual_location');
        }

        // Re-run deterministic decision & verification layers without issuing a redundant Gemini call.
        const decision = evaluateIncidentDecision(updatedExtraction, {
          rawDescription: existing.input.description,
          manualLocation: updatedManualLocation,
          hasCoordinates: Boolean(existing.input.coordinates),
          hasMediaAttachments: existing.input.attachments.length > 0,
          classificationSource: fieldsChanged.includes('incident_type')
            ? 'user_corrected'
            : existing.decision.classification_source,
        });

        const verification = await verifyFn({
          userDescription: existing.input.description,
          manualLocation: updatedManualLocation,
          coordinates: existing.input.coordinates,
          extraction: updatedExtraction,
          decision,
        });

        updatedExtraction.verification_status = verification.overall_status;

        const updatedRecord: IncidentRecord = {
          ...existing,
          input: {
            ...existing.input,
            manual_location: updatedManualLocation,
          },
          extraction: updatedExtraction,
          decision,
          verification,
          provenance: {
            ...existing.provenance,
            user_corrected: true,
            correction_history: [
              ...existing.provenance.correction_history,
              {
                edited_at: new Date().toISOString(),
                fields_changed: fieldsChanged.length > 0 ? fieldsChanged : ['reviewed'],
                ...(patch.note ? { note: patch.note } : {}),
              },
            ],
          },
        };

        const saved = store.update(id, updatedRecord);
        res.json({ incident: saved });
      } catch (error) {
        next(error);
      }
    },

    downloadReport(req: Request, res: Response, next: NextFunction): void {
      const id = String(req.params.id ?? '');
      const incident = store.getById(id);
      if (!incident) {
        next(new AppError(`Incident "${id}" was not found.`, 404, 'INCIDENT_NOT_FOUND', true));
        return;
      }

      const format = req.query.format === 'markdown' ? 'markdown' : 'json';
      if (format === 'markdown') {
        const markdown = generateMarkdownReport(incident);
        res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="sanket-report-${incident.id}.md"`);
        res.send(markdown);
        return;
      }

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="sanket-report-${incident.id}.json"`);
      res.send(JSON.stringify(incident, null, 2));
    },
  };
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_LABELS } from '@sanket/shared';
import { Clock, Download, ExternalLink, FileCheck2, MapPin } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import type { IncidentCorrectionPayload, IncidentRecord } from '../types/incident';
import { formatTimestamp, triggerFileDownload } from '../utils/reportExport';
import { CorrectionEditor } from './CorrectionEditor';
import { DecisionExplainabilityPanel } from './DecisionExplainabilityPanel';
import { ProvenanceSection } from './ProvenanceSection';
import { UrgencyBadge, VerificationBadge } from './StatusBadge';

interface IncidentAnalysisViewProps {
  incident: IncidentRecord;
  onCorrected: (updated: IncidentRecord) => void;
  showSubpageLinks?: boolean;
}

export function IncidentAnalysisView({
  incident,
  onCorrected,
  showSubpageLinks = true,
}: IncidentAnalysisViewProps) {
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownload = async (format: 'markdown' | 'json') => {
    setDownloadError(null);
    try {
      const blob = await apiClient.downloadReport(incident.id, format);
      const ext = format === 'markdown' ? 'md' : 'json';
      triggerFileDownload(blob, `sanket-report-${incident.id}.${ext}`);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Unable to download report.');
    }
  };

  const handleSaveCorrection = async (payload: IncidentCorrectionPayload) => {
    const updated = await apiClient.correctIncident(incident.id, payload);
    onCorrected(updated);
  };

  const displayLocation =
    incident.input.manual_location ?? incident.extraction.location?.raw_text ?? 'Not confirmed';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <UrgencyBadge urgency={incident.decision.final_urgency} />
              <VerificationBadge status={incident.verification.overall_status} />
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                {CATEGORY_LABELS[incident.decision.final_incident_type]}
              </span>
              {incident.provenance.user_corrected && (
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-900">
                  User Corrected
                </span>
              )}
            </div>

            <h2 className="text-xl font-bold text-slate-900">{incident.extraction.summary}</h2>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {displayLocation}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatTimestamp(incident.created_at)}
              </span>
              <span className="inline-flex items-center gap-1">
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                Model: <code>{incident.provenance.model_used}</code> ({incident.provenance.processing_ms} ms)
              </span>
              {incident.extraction.confidence !== null && (
                <span>
                  AI Extraction Confidence: {Math.round(incident.extraction.confidence * 100)}%
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleDownload('markdown')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Markdown Report
            </button>
            <button
              type="button"
              onClick={() => void handleDownload('json')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              JSON Report
            </button>
            {showSubpageLinks && (
              <>
                <Link
                  to={`/incidents/${incident.id}`}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Details <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </Link>
                <Link
                  to={`/verification/${incident.id}`}
                  className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-900 hover:bg-blue-100"
                >
                  Verification View
                </Link>
              </>
            )}
          </div>
        </div>

        {downloadError && (
          <p role="alert" className="text-xs font-medium text-red-700">
            {downloadError}
          </p>
        )}

        <CorrectionEditor incident={incident} onSave={handleSaveCorrection} />
      </div>

      <DecisionExplainabilityPanel decision={incident.decision} />
      <ProvenanceSection verification={incident.verification} />
    </div>
  );
}

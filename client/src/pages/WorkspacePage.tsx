import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { IncidentAnalysisView } from '../components/IncidentAnalysisView';
import { IncidentInputForm } from '../components/IncidentInputForm';
import { useHealthStatus } from '../hooks/useHealthStatus';
import { apiClient, type SubmitIncidentInput } from '../services/apiClient';
import type { IncidentRecord } from '../types/incident';

export default function WorkspacePage() {
  const { health } = useHealthStatus();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [currentIncident, setCurrentIncident] = useState<IncidentRecord | null>(null);

  const handleAnalyze = async (payload: SubmitIncidentInput) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const record = await apiClient.analyzeIncident(payload);
      setCurrentIncident(record);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to analyze the incident right now.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Incident Analysis Workspace</h1>
          <p className="text-sm text-slate-600">
            Convert messy real-world inputs into structured, safety-checked coordination outputs.
          </p>
        </div>
        {health && (
          <div className="text-xs text-slate-600 rounded-md border border-slate-200 bg-white px-3 py-1.5">
            Backend Gemini Status:{' '}
            <strong className={health.gemini.configured ? 'text-emerald-700' : 'text-amber-700'}>
              {health.gemini.configured ? `Ready (${health.gemini.model})` : 'API Key Missing'}
            </strong>
          </div>
        )}
      </div>

      <IncidentInputForm
        onSubmit={handleAnalyze}
        isSubmitting={isSubmitting}
        geminiConfigured={health ? health.gemini.configured : null}
      />

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-700 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">Analysis could not be completed</p>
            <p className="mt-0.5">{submitError}</p>
          </div>
        </div>
      )}

      {currentIncident && (
        <IncidentAnalysisView
          incident={currentIncident}
          onCorrected={(updated) => setCurrentIncident(updated)}
        />
      )}
    </div>
  );
}

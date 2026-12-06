import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { IncidentAnalysisView } from '../components/IncidentAnalysisView';
import { apiClient } from '../services/apiClient';
import type { IncidentRecord } from '../types/incident';

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [incident, setIncident] = useState<IncidentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    apiClient
      .getIncident(id)
      .then((data) => {
        if (active) {
          setIncident(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Incident not found.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
        {id && (
          <span className="text-xs text-slate-500">
            Record: <code>{id}</code>
          </span>
        )}
      </div>

      {loading && <p className="text-sm text-slate-600">Loading incident details...</p>}

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </div>
      )}

      {incident && (
        <>
          <IncidentAnalysisView
            incident={incident}
            onCorrected={(updated) => setIncident(updated)}
            showSubpageLinks={false}
          />

          <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Raw Input &amp; Provenance Metadata</h3>
            <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap">
              {incident.input.description || '(No text description submitted)'}
            </p>
            <div className="flex flex-wrap gap-2 text-xs text-slate-600">
              <span>Modalities: {incident.input.modalities_used.join(', ') || 'none'}</span>
              <span>• Attachments: {incident.input.attachments.length}</span>
              <span>• Revisions: {incident.provenance.correction_history.length}</span>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

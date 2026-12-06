import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { ProvenanceSection } from '../components/ProvenanceSection';
import { VerificationBadge } from '../components/StatusBadge';
import { useIncidents } from '../hooks/useIncidents';
import { apiClient } from '../services/apiClient';
import type { IncidentRecord } from '../types/incident';

export default function VerificationPage() {
  const { id } = useParams<{ id?: string }>();
  const { incidents, loading: listLoading } = useIncidents();
  const [selected, setSelected] = useState<IncidentRecord | null>(null);
  const [loadingSelected, setLoadingSelected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      let active = true;
      setLoadingSelected(true);
      apiClient
        .getIncident(id)
        .then((record) => {
          if (active) {
            setSelected(record);
            setError(null);
          }
        })
        .catch((err) => {
          if (active) setError(err instanceof Error ? err.message : 'Unable to load record.');
        })
        .finally(() => {
          if (active) setLoadingSelected(false);
        });
      return () => {
        active = false;
      };
    } else if (incidents.length > 0 && !selected) {
      setSelected(incidents[0] ?? null);
    }
    return undefined;
  }, [id, incidents, selected]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-emerald-700" aria-hidden="true" />
            <span>Verification &amp; Epistemic Audit View</span>
          </h1>
          <p className="text-sm text-slate-600">
            Inspect how claims are separated into User-Provided, AI-Inferred, Independently
            Verified, and Unknown buckets.
          </p>
        </div>

        {incidents.length > 0 && (
          <label className="text-xs font-medium text-slate-700 flex items-center gap-2">
            Inspect Incident:
            <select
              value={selected?.id ?? ''}
              onChange={(e) => {
                const found = incidents.find((item) => item.id === e.target.value) ?? null;
                setSelected(found);
              }}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {incidents.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id} — {item.extraction.summary.slice(0, 48)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </div>
      )}

      {loadingSelected || listLoading ? (
        <p className="text-sm text-slate-600">Loading verification record...</p>
      ) : selected ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">
                Incident ID: <code>{selected.id}</code>
              </p>
              <h2 className="text-lg font-semibold text-slate-900">{selected.extraction.summary}</h2>
            </div>
            <div className="flex items-center gap-2">
              <VerificationBadge status={selected.verification.overall_status} />
              <Link
                to={`/incidents/${selected.id}`}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Full Incident Details
              </Link>
            </div>
          </div>

          <ProvenanceSection verification={selected.verification} />
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            No Incident Selected Yet
          </h2>
          <p className="text-sm text-slate-600">
            Analyze an incident in the Workspace first to audit its four epistemic verification
            buckets and external OpenStreetMap / Open-Meteo source checks.
          </p>
          <Link
            to="/workspace"
            className="inline-flex rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            Analyze an Incident
          </Link>
        </div>
      )}
    </div>
  );
}

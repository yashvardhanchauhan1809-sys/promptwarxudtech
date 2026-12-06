import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_LABELS, INCIDENT_CATEGORIES, URGENCY_LEVELS } from '@sanket/shared';
import { ArrowRight, Inbox, RefreshCw } from 'lucide-react';
import { UrgencyBadge, VerificationBadge } from '../components/StatusBadge';
import { useIncidents } from '../hooks/useIncidents';
import { formatTimestamp } from '../utils/reportExport';

export default function DashboardPage() {
  const { incidents, loading, error, refresh } = useIncidents();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    return incidents.filter((item) => {
      if (categoryFilter !== 'all' && item.decision.final_incident_type !== categoryFilter) {
        return false;
      }
      if (urgencyFilter !== 'all' && item.decision.final_urgency !== urgencyFilter) {
        return false;
      }
      return true;
    });
  }, [incidents, categoryFilter, urgencyFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Incident Dashboard</h1>
          <p className="text-sm text-slate-600">
            Displays real incident records analyzed during the current server session (no fabricated
            live feeds).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>
          <Link
            to="/workspace"
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            New Analysis <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <label className="text-xs font-medium text-slate-700 flex items-center gap-2">
          Category:
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="all">All categories</option>
            {INCIDENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-medium text-slate-700 flex items-center gap-2">
          Urgency:
          <select
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs uppercase"
          >
            <option value="all">All levels</option>
            {URGENCY_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </label>

        <span className="ml-auto text-xs text-slate-600">
          Showing <strong>{filtered.length}</strong> of <strong>{incidents.length}</strong> recorded
          incidents
        </span>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-600">Loading recorded incidents...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <Inbox className="mx-auto h-9 w-9 text-slate-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">No Matching Incidents Recorded</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Submit a real or sample community report in the Incident Analysis Workspace to inspect
            structured outputs, decision rules, and verification breakdowns here.
          </p>
          <Link
            to="/workspace"
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            Go to Workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((incident) => (
            <article
              key={incident.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <UrgencyBadge urgency={incident.decision.final_urgency} />
                  <VerificationBadge status={incident.verification.overall_status} />
                  <span className="text-xs font-medium text-slate-600">
                    {CATEGORY_LABELS[incident.decision.final_incident_type]}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-slate-900">
                  {incident.extraction.summary}
                </h2>
                <p className="text-xs text-slate-600">
                  ID: <code>{incident.id}</code> • Recorded {formatTimestamp(incident.created_at)}
                  {incident.input.manual_location ? ` • ${incident.input.manual_location}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to={`/verification/${incident.id}`}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Verification
                </Link>
                <Link
                  to={`/incidents/${incident.id}`}
                  className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Open Details
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

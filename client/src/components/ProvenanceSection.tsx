import { ExternalLink, HelpCircle, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import type { VerificationBreakdown } from '../types/incident';
import { formatTimestamp } from '../utils/reportExport';

interface ProvenanceSectionProps {
  verification: VerificationBreakdown;
}

export function ProvenanceSection({ verification }: ProvenanceSectionProps) {
  return (
    <section aria-labelledby="provenance-heading" className="space-y-4">
      <div>
        <h3 id="provenance-heading" className="text-base font-semibold text-slate-900">
          Epistemic Verification &amp; Source Separation
        </h3>
        <p className="text-xs text-slate-600">
          SANKET AI strictly separates user-supplied observations, AI hypotheses, independently
          checked telemetry, and unresolved gaps.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <article className="rounded-lg border border-blue-200 bg-blue-50/50 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-950">
            <UserCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span>1. User-Provided Information</span>
          </div>
          {verification.user_provided.length > 0 ? (
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-800">
              {verification.user_provided.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-600">No explicit factual claims isolated.</p>
          )}
        </article>

        <article className="rounded-lg border border-purple-200 bg-purple-50/50 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-purple-950">
            <Sparkles className="h-4 w-4 text-purple-700" aria-hidden="true" />
            <span>2. AI-Inferred Details (Unverified)</span>
          </div>
          {verification.ai_inferred.length > 0 ? (
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-800">
              {verification.ai_inferred.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-600">No additional AI assumptions generated.</p>
          )}
        </article>

        <article className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-950">
            <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>3. Independently Verified Context</span>
          </div>
          {verification.independently_verified.length > 0 ? (
            <ul className="space-y-2 text-xs sm:text-sm text-slate-800">
              {verification.independently_verified.map((item, idx) => (
                <li key={idx} className="rounded bg-white/80 p-2 border border-emerald-100">
                  <p>{item.claim}</p>
                  <p className="mt-1 text-xs text-slate-600 flex flex-wrap items-center gap-2">
                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-emerald-800 underline hover:text-emerald-950"
                    >
                      {item.source_name}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <span>• Checked {formatTimestamp(item.checked_at)}</span>
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-700">
              No external open-data source confirmed claims in this report.
            </p>
          )}
        </article>

        <article className="rounded-lg border border-amber-200 bg-amber-50/60 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-950">
            <HelpCircle className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <span>4. Unknown or Missing Information</span>
          </div>
          {verification.unknown_or_missing.length > 0 ? (
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-800">
              {verification.unknown_or_missing.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-600">No missing information flags recorded.</p>
          )}
        </article>
      </div>

      {verification.external_checks.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            External Source Audit Trail
          </h4>
          <ul className="divide-y divide-slate-100 text-xs sm:text-sm">
            {verification.external_checks.map((check, idx) => (
              <li key={idx} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <a
                    href={check.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-blue-700 underline hover:text-blue-900 inline-flex items-center gap-1"
                  >
                    {check.source_name}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <p className="text-xs text-slate-600">{check.summary}</p>
                </div>
                <span className="inline-flex shrink-0 self-start sm:self-center rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                  {check.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

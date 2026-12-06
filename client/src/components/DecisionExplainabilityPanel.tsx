import { AlertTriangle, CheckSquare, PhoneCall, Scale, ShieldBan } from 'lucide-react';
import type { DecisionEvaluation } from '../types/incident';

interface DecisionExplainabilityPanelProps {
  decision: DecisionEvaluation;
}

export function DecisionExplainabilityPanel({ decision }: DecisionExplainabilityPanelProps) {
  return (
    <section aria-labelledby="decision-heading" className="space-y-4">
      <div>
        <h3 id="decision-heading" className="text-base font-semibold text-slate-900">
          Contextual Decision Engine &amp; Safety Guardrails
        </h3>
        <p className="text-xs text-slate-600">
          Deterministic rules inspect AI extractions for urgency hazards, missing information, and
          unsafe rescue instructions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CheckSquare className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span>Recommended Safe Actions &amp; Rationale</span>
          </div>
          <ol className="space-y-3">
            {decision.action_explanations.map((item, idx) => (
              <li key={idx} className="rounded-md border border-slate-100 bg-slate-50 p-3 text-sm">
                <p className="font-medium text-slate-900">
                  {idx + 1}. {item.action}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  <strong>Why:</strong> {item.why}
                </p>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <PhoneCall className="h-4 w-4 text-red-700" aria-hidden="true" />
            <span>Relevant Emergency Contacts</span>
          </div>
          <ul className="space-y-2.5">
            {decision.emergency_contacts.map((contact, idx) => (
              <li key={idx} className="rounded-md border border-slate-100 bg-slate-50 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{contact.label}</span>
                  <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-900">
                    {contact.number}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">{contact.scope}</p>
                <p className="text-xs text-slate-700 mt-1">{contact.note}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Scale className="h-4 w-4 text-slate-700" aria-hidden="true" />
          <span>Triggered Deterministic Rules ({decision.classification_source.replace('_', ' ')})</span>
        </div>
        <ul className="space-y-2 text-xs sm:text-sm">
          {decision.triggered_rules.map((rule, idx) => (
            <li key={`${rule.rule_id}-${idx}`} className="rounded bg-slate-50 p-2.5 border border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-800">
                  {rule.rule_id}
                </code>
                <span className="font-semibold text-slate-900">{rule.title}</span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {rule.reason} — <strong>{rule.impact}</strong>
              </p>
            </li>
          ))}
        </ul>
      </div>

      {decision.filtered_unsafe_instructions.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-red-900">
            <ShieldBan className="h-4 w-4" aria-hidden="true" />
            <span>Unsafe AI Suggestions Blocked by Safety Layer</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-xs text-red-900">
            {decision.filtered_unsafe_instructions.map((item, idx) => (
              <li key={idx}>
                <strong>Blocked:</strong> &ldquo;{item.original}&rdquo; — {item.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {decision.safety_notices.map((notice, idx) => (
        <div
          key={idx}
          role="note"
          className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-xs sm:text-sm ${
            notice.level === 'critical'
              ? 'border-red-200 bg-red-50 text-red-950'
              : 'border-amber-200 bg-amber-50 text-amber-950'
          }`}
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{notice.message}</span>
        </div>
      ))}
    </section>
  );
}

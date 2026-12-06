import { AlertOctagon, AlertTriangle, CheckCircle2, HelpCircle, Info } from 'lucide-react';
import type { UrgencyLevel, VerificationStatus } from '../types/incident';

const URGENCY_STYLES: Record<UrgencyLevel, string> = {
  critical: 'bg-red-100 text-red-900 border-red-300',
  high: 'bg-orange-100 text-orange-900 border-orange-300',
  medium: 'bg-amber-100 text-amber-900 border-amber-300',
  low: 'bg-sky-100 text-sky-900 border-sky-300',
};

const VERIFICATION_STYLES: Record<VerificationStatus, string> = {
  verified: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  partially_verified: 'bg-teal-100 text-teal-900 border-teal-300',
  unverified: 'bg-slate-100 text-slate-800 border-slate-300',
  unavailable: 'bg-amber-50 text-amber-900 border-amber-300',
};

const VERIFICATION_TEXT: Record<VerificationStatus, string> = {
  verified: 'Verified',
  partially_verified: 'Partially Verified',
  unverified: 'Unverified',
  unavailable: 'External Check Unavailable',
};

export function UrgencyBadge({ urgency }: { urgency: UrgencyLevel }) {
  const Icon = urgency === 'critical' ? AlertOctagon : urgency === 'high' ? AlertTriangle : Info;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${URGENCY_STYLES[urgency]}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{urgency}</span>
    </span>
  );
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const Icon =
    status === 'verified' || status === 'partially_verified' ? CheckCircle2 : HelpCircle;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${VERIFICATION_STYLES[status]}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{VERIFICATION_TEXT[status]}</span>
    </span>
  );
}

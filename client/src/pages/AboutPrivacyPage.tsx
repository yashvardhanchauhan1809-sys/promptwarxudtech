import { Lock, Server, ShieldAlert } from 'lucide-react';
import { useHealthStatus } from '../hooks/useHealthStatus';

export default function AboutPrivacyPage() {
  const { health } = useHealthStatus();

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">About SANKET AI, Privacy &amp; Safety</h1>
        <p className="text-sm text-slate-600 mt-1">
          Transparent engineering principles for community incident coordination.
        </p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <article className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Server className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <h2>Server-Only AI &amp; Secret Isolation</h2>
          </div>
          <p className="text-sm text-slate-600">
            All calls to Google&apos;s official <code>@google/genai</code> SDK run exclusively on
            the Express backend. No Gemini API key is ever bundled into browser JavaScript or
            logged in server outputs.
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Lock className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <h2>Minimal Data &amp; In-Memory Upload Handling</h2>
          </div>
          <p className="text-sm text-slate-600">
            Uploaded evidence files (max 3 files, 5 MB each) are inspected in memory by MIME type
            and magic-byte headers—never persisted to unprotected public disk folders. Avoid
            submitting personal IDs, phone numbers, or unrelated PII.
          </p>
        </article>
      </section>

      <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-2">
        <div className="flex items-center gap-2 font-semibold text-amber-950">
          <ShieldAlert className="h-5 w-5 text-amber-700" aria-hidden="true" />
          <h2>Emergency &amp; Limitation Disclosure</h2>
        </div>
        <ul className="list-disc pl-5 space-y-1 text-sm text-amber-950">
          <li>SANKET AI does not automatically notify police, fire, ambulance, or municipal teams.</li>
          <li>
            External checks (OpenStreetMap Nominatim and Open-Meteo) verify geographic/weather
            context only; they cannot confirm real-time ground events.
          </li>
          <li>
            Session incident records are stored in bounded server memory (up to 100 latest items)
            and reset on server restart.
          </li>
        </ul>
      </section>

      {health && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 text-xs sm:text-sm text-slate-700">
          <h2 className="font-semibold text-slate-900">Live Backend Diagnostics</h2>
          <p>
            Service: <code>{health.service}</code> • Environment: <code>{health.environment}</code>{' '}
            • Gemini Configured: <strong>{String(health.gemini.configured)}</strong> • Model:{' '}
            <code>{health.gemini.model}</code> • External Verification:{' '}
            <strong>{health.external_verification_enabled ? 'Enabled' : 'Disabled'}</strong>
          </p>
        </section>
      )}
    </div>
  );
}

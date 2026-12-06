import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Car,
  CheckCircle2,
  CloudRain,
  Flame,
  Layers,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';

const WORKFLOW_STAGES = [
  {
    step: '01',
    title: 'Unstructured Input',
    detail: 'Messy text, voice dictation, photos, audio recordings, PDFs, or landmarks.',
  },
  {
    step: '02',
    title: 'Gemini Understanding',
    detail: 'Server-side Gemini multimodal extraction into strict JSON schema.',
  },
  {
    step: '03',
    title: 'Structured Information',
    detail: 'Separates reported facts from AI inferences and missing gaps.',
  },
  {
    step: '04',
    title: 'Contextual Decision Engine',
    detail: 'Deterministic rules classify urgency, audit gaps, and explain actions.',
  },
  {
    step: '05',
    title: 'Verification & Safety Checks',
    detail: 'Filters unsafe rescue advice and cross-checks location/weather telemetry.',
  },
  {
    step: '06',
    title: 'Actionable Output',
    detail: 'Safe civilian next steps, helplines, human edits, and downloadable reports.',
  },
];

const SCENARIOS = [
  {
    icon: Car,
    title: 'Road Accidents',
    text: 'Extract injuries, fuel leaks, lane blockages, and highway/112 dispatch details.',
  },
  {
    icon: Flame,
    title: 'Fire & Public Safety',
    text: 'Flag electrical/gas escalation hazards and block dangerous civilian instructions.',
  },
  {
    icon: CloudRain,
    title: 'Flooding & Weather',
    text: 'Cross-reference location weather telemetry and warn against floodwater entry.',
  },
  {
    icon: Wrench,
    title: 'Community Infrastructure',
    text: 'Structure sinkholes, exposed wires, broken water mains, and missing landmark info.',
  },
  {
    icon: Building2,
    title: 'Public Service Disruptions',
    text: 'Organize power, water, and civic outage reports for municipal follow-up.',
  },
];

export default function LandingPage() {
  return (
    <div className="space-y-12">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Community Incident Intelligence Platform</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            SANKET AI: From Chaos to Coordinated Action.
          </h1>

          <p className="text-base sm:text-lg text-slate-700 leading-relaxed">
            During road crashes, fires, floods, or civic hazards, people send fragmented text,
            voice notes, and photos. SANKET AI bridges messy human intent and structured community
            coordination—while strictly separating verified facts from AI assumptions.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/workspace"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
            >
              <span>Open Incident Workspace</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/verification"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>Inspect Verification Model</span>
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="workflow-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-blue-700" aria-hidden="true" />
          <h2 id="workflow-heading" className="text-xl font-bold text-slate-900">
            Core Intelligence Pipeline
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {WORKFLOW_STAGES.map((stage) => (
            <article
              key={stage.step}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-1.5"
            >
              <span className="text-xs font-bold text-blue-700">STAGE {stage.step}</span>
              <h3 className="text-base font-semibold text-slate-900">{stage.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600">{stage.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="scenarios-heading" className="space-y-4">
        <h2 id="scenarios-heading" className="text-xl font-bold text-slate-900">
          Supported Community Scenarios
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SCENARIOS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
              >
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600">{item.text}</p>
              </article>
            );
          })}

          <article className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-semibold text-emerald-950">Epistemic Honesty Guarantee</h3>
            <p className="text-xs sm:text-sm text-emerald-900">
              Never fabricates live statistics, citations, or authority dispatch claims. Every
              output distinguishes fact, inference, external verification, and unknowns.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}

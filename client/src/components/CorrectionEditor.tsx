import { useId, useState, type FormEvent } from 'react';
import {
  CATEGORY_LABELS,
  INCIDENT_CATEGORIES,
  URGENCY_LEVELS,
} from '@sanket/shared';
import { Edit3, Loader2, Save } from 'lucide-react';
import type {
  IncidentCategory,
  IncidentCorrectionPayload,
  IncidentRecord,
  UrgencyLevel,
} from '../types/incident';

interface CorrectionEditorProps {
  incident: IncidentRecord;
  onSave: (payload: IncidentCorrectionPayload) => Promise<void>;
}

export function CorrectionEditor({ incident, onSave }: CorrectionEditorProps) {
  const categoryId = useId();
  const urgencyId = useId();
  const locationId = useId();
  const summaryId = useId();
  const factsId = useId();
  const noteId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [incidentType, setIncidentType] = useState<IncidentCategory>(
    incident.decision.final_incident_type,
  );
  const [urgency, setUrgency] = useState<UrgencyLevel>(incident.decision.final_urgency);
  const [summary, setSummary] = useState(incident.extraction.summary);
  const [manualLocation, setManualLocation] = useState(
    incident.input.manual_location ?? incident.extraction.location?.raw_text ?? '',
  );
  const [factsText, setFactsText] = useState(incident.extraction.reported_facts.join('\n'));
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const cleanedFacts = factsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      await onSave({
        incident_type: incidentType,
        urgency,
        summary: summary.trim(),
        manual_location: manualLocation.trim() ? manualLocation.trim() : null,
        reported_facts: cleanedFacts,
        note: note.trim() || undefined,
      });
      setIsOpen(false);
      setNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save corrections.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-xs sm:text-sm text-slate-700">
          Spot an inaccuracy in the AI extraction? Correct fields directly—deterministic decision
          &amp; verification rules re-evaluate immediately without extra AI calls.
        </p>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
        >
          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
          Review &amp; Correct Details
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-blue-200 bg-blue-50/40 p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-900">Human-in-the-Loop Correction</h4>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          Cancel
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label htmlFor={categoryId} className="block text-xs font-medium text-slate-800">
            Incident Category
          </label>
          <select
            id={categoryId}
            value={incidentType}
            onChange={(e) => setIncidentType(e.target.value as IncidentCategory)}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {INCIDENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor={urgencyId} className="block text-xs font-medium text-slate-800">
            Urgency Level
          </label>
          <select
            id={urgencyId}
            value={urgency}
            onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm uppercase"
          >
            {URGENCY_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor={locationId} className="block text-xs font-medium text-slate-800">
          Location / Landmark
        </label>
        <input
          id={locationId}
          type="text"
          value={manualLocation}
          onChange={(e) => setManualLocation(e.target.value)}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={summaryId} className="block text-xs font-medium text-slate-800">
          Incident Summary
        </label>
        <textarea
          id={summaryId}
          rows={2}
          required
          minLength={5}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={factsId} className="block text-xs font-medium text-slate-800">
          User-Reported Facts (one per line)
        </label>
        <textarea
          id={factsId}
          rows={3}
          value={factsText}
          onChange={(e) => setFactsText(e.target.value)}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={noteId} className="block text-xs font-medium text-slate-800">
          Correction Note <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <input
          id={noteId}
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Why was this corrected?"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Updating...
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5" aria-hidden="true" /> Save &amp; Re-Verify
            </>
          )}
        </button>
      </div>
    </form>
  );
}

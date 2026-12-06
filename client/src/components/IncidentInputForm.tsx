import { useCallback, useId, useState, type FormEvent } from 'react';
import { SAMPLE_SCENARIO_PRESETS } from '@sanket/shared';
import { Crosshair, Loader2, MapPin, Mic, MicOff, Send, Sparkles } from 'lucide-react';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type { SubmitIncidentInput } from '../services/apiClient';
import { FileUploadZone } from './FileUploadZone';

interface IncidentInputFormProps {
  onSubmit: (payload: SubmitIncidentInput) => Promise<void>;
  isSubmitting: boolean;
  geminiConfigured: boolean | null;
}

export function IncidentInputForm({
  onSubmit,
  isSubmitting,
  geminiConfigured,
}: IncidentInputFormProps) {
  const descId = useId();
  const locationId = useId();
  const contextId = useId();

  const [description, setDescription] = useState('');
  const [manualLocation, setManualLocation] = useState('');
  const [contextNotes, setContextNotes] = useState('');
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [usedVoiceInput, setUsedVoiceInput] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleVoiceTranscript = useCallback((chunk: string) => {
    setUsedVoiceInput(true);
    setDescription((prev) => (prev.trim() ? `${prev.trim()} ${chunk}` : chunk));
  }, []);

  const voice = useVoiceInput(handleVoiceTranscript);

  const handleGetGps = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Browser geolocation is unavailable on this device.');
      return;
    }
    setGeoStatus('Requesting device coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoordinates({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
        setGeoStatus(
          `Attached coordinates: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`,
        );
      },
      () => {
        setGeoStatus('Location permission denied or unavailable. Enter location manually instead.');
      },
      { enableHighAccuracy: false, timeout: 6000 },
    );
  };

  const loadSample = (presetId: string) => {
    const preset = SAMPLE_SCENARIO_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setDescription(preset.description);
    setManualLocation(preset.manual_location);
    setContextNotes(preset.context_notes);
    setCoordinates(null);
    setGeoStatus(null);
    setValidationError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setValidationError(null);

    const trimmed = description.trim();
    if (!trimmed && files.length === 0) {
      setValidationError(
        'Please describe the incident, dictate via voice, or attach at least one image/audio/document file.',
      );
      return;
    }
    if (trimmed && trimmed.length < 10 && files.length === 0) {
      setValidationError('Please enter at least 10 characters so SANKET AI can extract reliable structure.');
      return;
    }

    await onSubmit({
      description: trimmed,
      manualLocation: manualLocation.trim() || undefined,
      latitude: coordinates?.latitude,
      longitude: coordinates?.longitude,
      contextNotes: contextNotes.trim() || undefined,
      usedVoiceInput,
      files,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Report &amp; Structure an Incident</h2>
          <p className="text-xs text-slate-600">
            Provide raw text, voice dictation, photos, audio, or incident documents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Test scenarios:
          </span>
          {SAMPLE_SCENARIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={isSubmitting}
              onClick={() => loadSample(preset.id)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {geminiConfigured === false && (
        <div
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950"
        >
          <strong>Server AI Key Not Configured:</strong> The backend Gemini API credential is currently
          unset on the server. Submissions will return a transparent{' '}
          <code>503 GEMINI_NOT_CONFIGURED</code> status instead of fabricating AI results.
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={descId} className="block text-sm font-medium text-slate-800">
            Incident Description / Voice Transcript
          </label>
          <button
            type="button"
            onClick={voice.isListening ? voice.stopListening : voice.startListening}
            disabled={isSubmitting || !voice.isSupported}
            aria-pressed={voice.isListening}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              voice.isListening
                ? 'border-red-300 bg-red-50 text-red-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            } disabled:opacity-50`}
          >
            {voice.isListening ? (
              <>
                <MicOff className="h-3.5 w-3.5" aria-hidden="true" /> Stop Dictation
              </>
            ) : (
              <>
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                {voice.isSupported ? 'Voice Input' : 'Voice Unsupported'}
              </>
            )}
          </button>
        </div>

        <textarea
          id={descId}
          rows={4}
          value={description}
          disabled={isSubmitting}
          maxLength={6000}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Example: Two vehicles collided near the railway flyover, fuel is leaking, traffic is blocked, and one person appears injured..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
        />

        {voice.isListening && (
          <p aria-live="polite" className="text-xs font-medium text-red-700">
            Listening via browser microphone... Speak clearly and click Stop Dictation when done.
          </p>
        )}
        {voice.voiceError && (
          <p role="alert" className="text-xs text-amber-800">
            {voice.voiceError}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor={locationId} className="block text-sm font-medium text-slate-800">
            Location / Landmark <span className="text-slate-500 font-normal">(optional)</span>
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <MapPin
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                id={locationId}
                type="text"
                value={manualLocation}
                disabled={isSubmitting}
                maxLength={300}
                onChange={(e) => setManualLocation(e.target.value)}
                placeholder="Street, landmark, city"
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>
            <button
              type="button"
              onClick={handleGetGps}
              disabled={isSubmitting}
              title="Use optional device GPS coordinates"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 shrink-0"
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" /> GPS
            </button>
          </div>
          {geoStatus && <p className="text-xs text-slate-600">{geoStatus}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor={contextId} className="block text-sm font-medium text-slate-800">
            Contextual Notes <span className="text-slate-500 font-normal">(traffic, weather, crowd)</span>
          </label>
          <input
            id={contextId}
            type="text"
            value={contextNotes}
            disabled={isSubmitting}
            maxLength={1500}
            onChange={(e) => setContextNotes(e.target.value)}
            placeholder="e.g. Heavy rain, school zone, evening rush"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
          />
        </div>
      </div>

      <FileUploadZone files={files} onChange={setFiles} disabled={isSubmitting} />

      {validationError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
          {validationError}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <p className="text-xs text-slate-500">
          Do not submit sensitive personal data (Aadhaar, passwords, bank numbers).
        </p>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 transition-colors"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Analyzing with Gemini &amp; Safety Rules...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Analyze &amp; Coordinate</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

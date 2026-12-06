import { useId, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  MAX_UPLOAD_FILES,
} from '@sanket/shared';
import { FileAudio, FileText, Image as ImageIcon, Trash2, UploadCloud } from 'lucide-react';
import { formatBytes } from '../utils/reportExport';

interface FileUploadZoneProps {
  files: File[];
  onChange: (nextFiles: File[]) => void;
  disabled?: boolean;
}

const ALLOWED_SET = new Set<string>(ALLOWED_UPLOAD_MIME_TYPES);

export function FileUploadZone({ files, onChange, disabled }: FileUploadZoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    setFileError(null);

    const next = [...files];
    for (const candidate of Array.from(incoming)) {
      if (next.length >= MAX_UPLOAD_FILES) {
        setFileError(`Maximum ${MAX_UPLOAD_FILES} attachments allowed per submission.`);
        break;
      }
      if (!ALLOWED_SET.has(candidate.type)) {
        setFileError(
          `Unsupported file type for "${candidate.name}". Allowed: JPEG, PNG, WEBP, PDF, TXT, WEBM, MP3, WAV, OGG.`,
        );
        continue;
      }
      if (candidate.size <= 0 || candidate.size > MAX_FILE_SIZE_BYTES) {
        setFileError(`"${candidate.name}" must be non-empty and under 5 MB.`);
        continue;
      }
      const duplicate = next.some(
        (existing) => existing.name === candidate.name && existing.size === candidate.size,
      );
      if (!duplicate) {
        next.push(candidate);
      }
    }
    onChange(next);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    addFiles(event.target.files);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    if (!disabled) {
      addFiles(event.dataTransfer.files);
    }
  };

  const removeFile = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
    setFileError(null);
  };

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="block text-sm font-medium text-slate-800">
        Evidence Attachments <span className="text-slate-500 font-normal">(optional, up to 3 files, 5 MB max each)</span>
      </label>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`rounded-lg border-2 border-dashed p-4 text-center transition-colors ${
          dragActive
            ? 'border-blue-600 bg-blue-50'
            : 'border-slate-300 bg-slate-50 hover:border-slate-400'
        }`}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          disabled={disabled}
          accept={ALLOWED_UPLOAD_MIME_TYPES.join(',')}
          onChange={handleInputChange}
          className="sr-only"
        />

        <UploadCloud className="mx-auto h-7 w-7 text-slate-500" aria-hidden="true" />
        <p className="mt-1.5 text-sm text-slate-700">
          Drag and drop photos, audio notes, or PDF/text documents, or{' '}
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="font-semibold text-blue-700 underline hover:text-blue-800 disabled:opacity-50"
          >
            browse files
          </button>
          .
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Accepted: JPEG, PNG, WEBP, PDF, TXT, WEBM, MP3, WAV, OGG
        </p>
      </div>

      {fileError && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {fileError}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-2" aria-label="Attached files">
          {files.map((file, idx) => {
            const Icon = file.type.startsWith('image/')
              ? ImageIcon
              : file.type.startsWith('audio/')
                ? FileAudio
                : FileText;
            return (
              <li
                key={`${file.name}-${file.size}`}
                className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
                  <span className="truncate font-medium text-slate-800">{file.name}</span>
                  <span className="text-xs text-slate-500 shrink-0">{formatBytes(file.size)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  disabled={disabled}
                  aria-label={`Remove ${file.name}`}
                  className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

import type {
  ApiHealthResponse,
  IncidentCorrectionPayload,
  IncidentRecord,
} from '../types/incident';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

interface ErrorResponseShape {
  error?: {
    code?: string;
    message?: string;
  };
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');

  if (!response.ok) {
    if (isJson) {
      const errBody = (await response.json()) as ErrorResponseShape;
      throw new ApiClientError(
        errBody.error?.message || `Request failed with status ${response.status}`,
        response.status,
        errBody.error?.code || 'API_ERROR',
      );
    }
    throw new ApiClientError(`Request failed with status ${response.status}`, response.status);
  }

  return (await response.json()) as T;
}

export interface SubmitIncidentInput {
  description: string;
  manualLocation?: string;
  latitude?: number;
  longitude?: number;
  contextNotes?: string;
  usedVoiceInput?: boolean;
  files: File[];
}

export const apiClient = {
  async getHealth(): Promise<ApiHealthResponse> {
    const response = await fetch('/api/health');
    return parseJsonOrThrow<ApiHealthResponse>(response);
  },

  async analyzeIncident(input: SubmitIncidentInput): Promise<IncidentRecord> {
    const formData = new FormData();
    formData.append('description', input.description);
    if (input.manualLocation) {
      formData.append('manual_location', input.manualLocation);
    }
    if (input.latitude !== undefined && input.longitude !== undefined) {
      formData.append('latitude', String(input.latitude));
      formData.append('longitude', String(input.longitude));
    }
    if (input.contextNotes) {
      formData.append('context_notes', input.contextNotes);
    }
    formData.append('used_voice_input', String(Boolean(input.usedVoiceInput)));

    for (const file of input.files) {
      formData.append('files', file);
    }

    const response = await fetch('/api/incidents/analyze', {
      method: 'POST',
      body: formData,
    });

    const data = await parseJsonOrThrow<{ incident: IncidentRecord }>(response);
    return data.incident;
  },

  async listIncidents(): Promise<IncidentRecord[]> {
    const response = await fetch('/api/incidents');
    const data = await parseJsonOrThrow<{ incidents: IncidentRecord[] }>(response);
    return data.incidents;
  },

  async getIncident(id: string): Promise<IncidentRecord> {
    const response = await fetch(`/api/incidents/${encodeURIComponent(id)}`);
    const data = await parseJsonOrThrow<{ incident: IncidentRecord }>(response);
    return data.incident;
  },

  async correctIncident(
    id: string,
    payload: IncidentCorrectionPayload,
  ): Promise<IncidentRecord> {
    const response = await fetch(`/api/incidents/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await parseJsonOrThrow<{ incident: IncidentRecord }>(response);
    return data.incident;
  },

  async downloadReport(id: string, format: 'markdown' | 'json'): Promise<Blob> {
    const response = await fetch(
      `/api/incidents/${encodeURIComponent(id)}/report?format=${format}`,
    );
    if (!response.ok) {
      throw new ApiClientError('Failed to generate downloadable report.', response.status);
    }
    return response.blob();
  },
};

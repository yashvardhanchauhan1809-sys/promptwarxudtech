import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..', '..');

// Load .env from repo root if present; never throws if missing (e.g. Render injects env vars directly).
dotenv.config({ path: path.join(repoRoot, '.env') });

export interface ServerConfig {
  port: number;
  host: string;
  nodeEnv: string;
  isProduction: boolean;
  geminiApiKey: string;
  geminiModel: string;
  allowedOrigins: string[];
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  analyzeRateLimitMax: number;
  enableExternalVerification: boolean;
  clientDistPath: string;
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function loadConfig(): ServerConfig {
  const nodeEnv = process.env.NODE_ENV?.trim() || 'development';
  const allowedOriginsRaw = process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173,http://localhost:5000';

  return {
    port: parsePositiveInt(process.env.PORT, 5000),
    host: '0.0.0.0',
    nodeEnv,
    isProduction: nodeEnv === 'production',
    geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
    geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
    allowedOrigins: allowedOriginsRaw
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    rateLimitWindowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    rateLimitMaxRequests: parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 60),
    analyzeRateLimitMax: parsePositiveInt(process.env.ANALYZE_RATE_LIMIT_MAX, 15),
    enableExternalVerification: process.env.ENABLE_EXTERNAL_VERIFICATION !== 'false',
    clientDistPath: path.resolve(repoRoot, 'client', 'dist'),
  };
}

export const config = loadConfig();

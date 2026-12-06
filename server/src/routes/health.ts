import { Router } from 'express';
import type { ApiHealthResponse } from '@sanket/shared';
import { config } from '../config/env.js';

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    const geminiConfigured = Boolean(config.geminiApiKey);
    const payload: ApiHealthResponse = {
      status: geminiConfigured ? 'ok' : 'degraded',
      service: 'sanket-ai',
      timestamp: new Date().toISOString(),
      environment: config.nodeEnv,
      uptime_seconds: Math.round(process.uptime()),
      gemini: {
        configured: geminiConfigured,
        model: config.geminiModel,
        status: geminiConfigured ? 'ready' : 'missing_api_key',
      },
      external_verification_enabled: config.enableExternalVerification,
    };

    res.status(200).json(payload);
  });

  return router;
}

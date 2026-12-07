import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { config } from './config/env.js';
import type { IncidentControllerDeps } from './controllers/incidentController.js';
import { errorHandler } from './middleware/errorHandler.js';
import { generalApiLimiter } from './middleware/rateLimiter.js';
import { createHealthRouter } from './routes/health.js';
import { createIncidentsRouter } from './routes/incidents.js';
import { logger } from './utils/logger.js';

export interface CreateAppOptions extends IncidentControllerDeps {
  serveClient?: boolean;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  // Required behind Render / reverse proxies so rate limiting uses the real client IP.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'", 'data:'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin/non-browser tools (curl, health checks) and explicit allowed dev origins.
        if (!origin || config.allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    }),
  );

  app.use(express.json({ limit: '512kb' }));
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));

  // Lightweight redacted request logging in non-test environments
  if (config.nodeEnv !== 'test') {
    app.use('/api', (req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        logger.info('API request completed', {
          method: req.method,
          path: req.originalUrl.split('?')[0],
          status: res.statusCode,
          duration_ms: Date.now() - start,
        });
      });
      next();
    });
  }

  app.use('/api', createHealthRouter());
  app.use('/api', generalApiLimiter);
  app.use('/api/incidents', createIncidentsRouter(options));

  // Explicit 404 JSON for unknown API routes before SPA fallback
  app.use('/api/*', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'API_ROUTE_NOT_FOUND',
        message: 'Requested API endpoint does not exist.',
      },
    });
  });

  const shouldServeClient = options.serveClient ?? true;
  if (shouldServeClient && fs.existsSync(config.clientDistPath)) {
    app.use(
      express.static(config.clientDistPath, {
        maxAge: config.isProduction ? '1d' : 0,
        index: 'index.html',
      }),
    );

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(config.clientDistPath, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}

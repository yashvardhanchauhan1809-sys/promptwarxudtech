import { createApp } from './app.js';
import { config } from './config/env.js';
import { logger } from './utils/logger.js';

const app = createApp();

const server = app.listen(config.port, config.host, () => {
  logger.info('SANKET AI server listening', {
    host: config.host,
    port: config.port,
    environment: config.nodeEnv,
    gemini_configured: Boolean(config.geminiApiKey),
    gemini_model: config.geminiModel,
  });
});

function shutdown(signal: string): void {
  logger.info('Shutdown signal received', { signal });
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

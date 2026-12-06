import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

export const generalApiLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  limit: config.rateLimitMaxRequests,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this client. Please wait and try again.',
    },
  },
});

export const analyzeEndpointLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  limit: config.analyzeRateLimitMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: {
      code: 'ANALYZE_RATE_LIMIT_EXCEEDED',
      message: 'Analysis rate limit reached. Please wait before submitting additional incidents.',
    },
  },
});

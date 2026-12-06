import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof multer.MulterError) {
    const isSizeError = err.code === 'LIMIT_FILE_SIZE';
    res.status(isSizeError ? 413 : 400).json({
      error: {
        code: err.code,
        message: isSizeError
          ? 'Uploaded file exceeds the maximum allowed size of 5 MB.'
          : 'Invalid multipart upload request.',
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message ?? 'Request validation failed.',
        details: err.flatten(),
      },
    });
    return;
  }

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error('Handled application error', {
        path: req.path,
        method: req.method,
        code: err.code,
        statusCode: err.statusCode,
        message: err.message,
      });
    }
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.expose ? err.message : 'An unexpected server error occurred.',
        ...(err.expose && err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  const unexpectedMessage = err instanceof Error ? err.message : 'Unknown error';
  logger.error('Unhandled server error', {
    path: req.path,
    method: req.method,
    message: unexpectedMessage,
  });

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred while processing your request.',
    },
  });
}

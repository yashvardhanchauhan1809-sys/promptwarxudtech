import path from 'node:path';
import type { Request } from 'express';
import multer, { type FileFilterCallback } from 'multer';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  MAX_UPLOAD_FILES,
} from '@sanket/shared';
import { AppError } from '../utils/errors.js';

const ALLOWED_MIME_SET = new Set<string>(ALLOWED_UPLOAD_MIME_TYPES);

export function sanitizeFilename(originalName: string): string {
  const base = path.basename(originalName || 'upload');
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
  return cleaned || 'evidence_file';
}

export function validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length === 0) return false;

  switch (mimeType) {
    case 'image/jpeg':
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case 'image/webp':
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'application/pdf':
      return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    case 'audio/wav':
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WAVE'
      );
    case 'audio/ogg':
      return buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === 'OggS';
    case 'audio/webm':
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    case 'audio/mpeg':
    case 'audio/mp3':
      return (
        buffer.length >= 3 &&
        (buffer.subarray(0, 3).toString('ascii') === 'ID3' ||
          (buffer[0] === 0xff && ((buffer[1] ?? 0) & 0xe0) === 0xe0))
      );
    case 'text/plain':
      // Reject binary data disguised as plain text by checking for NUL bytes in first 2KB
      return !buffer.subarray(0, 2048).includes(0x00);
    default:
      return false;
  }
}

export function validateUploadedFiles(files: Express.Multer.File[]): void {
  if (files.length > MAX_UPLOAD_FILES) {
    throw new AppError(
      `At most ${MAX_UPLOAD_FILES} files may be attached per incident.`,
      400,
      'TOO_MANY_FILES',
      true,
    );
  }

  for (const file of files) {
    if (!ALLOWED_MIME_SET.has(file.mimetype)) {
      throw new AppError(
        `Unsupported file type "${file.mimetype}". Allowed types: JPEG, PNG, WEBP, PDF, TXT, WEBM, MP3, WAV, OGG.`,
        400,
        'INVALID_FILE_TYPE',
        true,
      );
    }
    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      throw new AppError(
        `File "${sanitizeFilename(file.originalname)}" exceeds the 5 MB limit or is empty.`,
        413,
        'INVALID_FILE_SIZE',
        true,
      );
    }
    if (!validateMagicBytes(file.buffer, file.mimetype)) {
      throw new AppError(
        `File "${sanitizeFilename(file.originalname)}" content does not match declared type "${file.mimetype}".`,
        400,
        'FILE_SIGNATURE_MISMATCH',
        true,
      );
    }
  }
}

export const evidenceUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: MAX_UPLOAD_FILES,
    fileSize: MAX_FILE_SIZE_BYTES,
    fields: 12,
  },
  fileFilter: (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    if (!ALLOWED_MIME_SET.has(file.mimetype)) {
      cb(
        new AppError(
          `Unsupported file type "${file.mimetype}". Allowed types: JPEG, PNG, WEBP, PDF, TXT, WEBM, MP3, WAV, OGG.`,
          400,
          'INVALID_FILE_TYPE',
          true,
        ),
      );
      return;
    }
    cb(null, true);
  },
});

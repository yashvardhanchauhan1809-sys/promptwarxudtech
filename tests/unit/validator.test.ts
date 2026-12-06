import { describe, expect, it } from 'vitest';
import { MAX_FILE_SIZE_BYTES } from '@sanket/shared';
import {
  sanitizeFilename,
  validateMagicBytes,
  validateUploadedFiles,
} from '../../server/src/middleware/upload.js';
import {
  validateAnalyzeInput,
  validateCorrectionInput,
} from '../../server/src/validators/incidentValidator.js';

describe('Incident Input & Upload Validation', () => {
  it('rejects empty submission with no description and no files', () => {
    expect(() => validateAnalyzeInput({ description: '   ' }, 0)).toThrow(
      /provide an incident description/i,
    );
  });

  it('rejects short description (< 10 chars) when no media is attached', () => {
    expect(() => validateAnalyzeInput({ description: 'help' }, 0)).toThrow(
      /at least 10 characters/i,
    );
  });

  it('rejects single coordinate without its pair', () => {
    expect(() =>
      validateAnalyzeInput({ description: 'Flooding near bridge', latitude: '12.97' }, 0),
    ).toThrow(/Both latitude and longitude/i);
  });

  it('accepts valid description with paired coordinates', () => {
    const parsed = validateAnalyzeInput(
      {
        description: 'Water main burst near metro pillar 12',
        manual_location: 'MG Road, Bengaluru',
        latitude: '12.9756',
        longitude: '77.6066',
        used_voice_input: 'true',
      },
      0,
    );
    expect(parsed.latitude).toBeCloseTo(12.9756);
    expect(parsed.longitude).toBeCloseTo(77.6066);
    expect(parsed.used_voice_input).toBe(true);
  });

  it('validates magic bytes for PNG, JPEG, PDF, and rejects spoofed executables', () => {
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    const validPdf = Buffer.from('%PDF-1.7\n...');
    const fakePng = Buffer.from('MZ\x90\x00This is an exe disguised as png');

    expect(validateMagicBytes(validPng, 'image/png')).toBe(true);
    expect(validateMagicBytes(validJpeg, 'image/jpeg')).toBe(true);
    expect(validateMagicBytes(validPdf, 'application/pdf')).toBe(true);
    expect(validateMagicBytes(fakePng, 'image/png')).toBe(false);
  });

  it('rejects oversized uploads and disallowed MIME types', () => {
    const oversizedFile = {
      originalname: 'huge.png',
      mimetype: 'image/png',
      size: MAX_FILE_SIZE_BYTES + 1,
      buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    } as Express.Multer.File;

    expect(() => validateUploadedFiles([oversizedFile])).toThrow(/5 MB limit/i);

    const badMime = {
      originalname: 'payload.html',
      mimetype: 'text/html',
      size: 20,
      buffer: Buffer.from('<script>alert(1)</script>'),
    } as Express.Multer.File;

    expect(() => validateUploadedFiles([badMime])).toThrow(/Unsupported file type/i);
  });

  it('sanitizes filenames against path traversal', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeFilename('crash photo (1).jpg')).toBe('crash_photo__1_.jpg');
  });

  it('requires at least one field for user correction', () => {
    expect(() => validateCorrectionInput({})).toThrow(/At least one field/i);
  });
});

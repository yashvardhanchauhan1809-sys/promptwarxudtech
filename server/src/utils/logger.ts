const SENSITIVE_KEY_PATTERN = /(api[-_]?key|token|secret|password|authorization|cookie)/i;
const GOOGLE_KEY_PATTERN = /AIza[0-9A-Za-z_-]{20,}/g;

export function redactSensitiveText(input: string): string {
  return input.replace(GOOGLE_KEY_PATTERN, '[REDACTED_API_KEY]');
}

export function sanitizeMeta(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      output[key] = '[REDACTED]';
    } else if (typeof value === 'string') {
      output[key] = redactSensitiveText(value);
    } else {
      output[key] = value;
    }
  }
  return output;
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>): void {
    const payload = {
      level: 'info',
      time: new Date().toISOString(),
      message: redactSensitiveText(message),
      ...(meta ? { meta: sanitizeMeta(meta) } : {}),
    };
    console.log(JSON.stringify(payload));
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    const payload = {
      level: 'warn',
      time: new Date().toISOString(),
      message: redactSensitiveText(message),
      ...(meta ? { meta: sanitizeMeta(meta) } : {}),
    };
    console.warn(JSON.stringify(payload));
  },
  error(message: string, meta?: Record<string, unknown>): void {
    const payload = {
      level: 'error',
      time: new Date().toISOString(),
      message: redactSensitiveText(message),
      ...(meta ? { meta: sanitizeMeta(meta) } : {}),
    };
    console.error(JSON.stringify(payload));
  },
};

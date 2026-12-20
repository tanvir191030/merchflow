import 'server-only';
import { ZodError } from 'zod';
import type { ErrorCode } from '@/types/api';

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  INVALID_FILE: 400,
  PAYLOAD_TOO_LARGE: 413,
  NOT_FOUND: 404,
  CONFLICT: 409,
  DUPLICATE: 409,
  DISPATCH_NOT_CONFIGURED: 409,
  EXTRACTION_INVALID: 422,
  RATE_LIMITED: 429,
  GEMINI_ERROR: 502,
  STORAGE_ERROR: 502,
  DB_ERROR: 500,
  INTERNAL: 500,
};

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function ok<T>(
  data: T,
  init?: { status?: number; notice?: string },
): Response {
  return Response.json(
    {
      ok: true,
      data,
      ...(init?.notice ? { notice: init.notice } : {}),
    },
    { status: init?.status ?? 200 },
  );
}

export function fail(
  code: ErrorCode,
  message: string,
  details?: unknown,
  statusOverride?: number,
): Response {
  return Response.json(
    {
      ok: false,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status: statusOverride ?? STATUS_BY_CODE[code] },
  );
}

/**
 * Wraps an App Router handler with uniform AppError / ZodError / unexpected-error catching.
 */
export function handle<C = unknown>(
  name: string,
  fn: (req: Request, ctx: C) => Promise<Response>,
): (req: Request, ctx: C) => Promise<Response> {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      return await fn(req, ctx);
    } catch (err) {
      if (err instanceof AppError) {
        return fail(err.code, err.message, err.details);
      }
      if (err instanceof ZodError) {
        const issues = err.issues.slice(0, 20).map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        }));
        const first = issues[0];
        const msg = first
          ? `Validation error${first.path ? ` at ${first.path}` : ''}: ${first.message}`
          : 'Invalid request payload';
        return fail('VALIDATION_ERROR', msg, issues);
      }
      if (err instanceof SyntaxError) {
        return fail('VALIDATION_ERROR', 'Malformed JSON body');
      }
      console.error(`[API:${name}] Unhandled error:`, err);
      return fail('INTERNAL', 'Internal server error');
    }
  };
}

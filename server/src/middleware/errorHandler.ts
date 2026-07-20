import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError, ErrorCode, type FieldError } from '../lib/errors.js';
import { env } from '../config/env.js';

function zodToFieldErrors(error: ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const body: {
      error: string;
      code: string;
      details?: FieldError[];
    } = {
      error: err.message,
      code: err.code,
    };

    if (err.details && err.details.length > 0) {
      body.details = err.details;
    }

    res.status(err.statusCode).json(body);
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      code: ErrorCode.VALIDATION_ERROR,
      details: zodToFieldErrors(err),
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      error: 'Invalid JSON in request body',
      code: ErrorCode.VALIDATION_ERROR,
    });
    return;
  }

  if (env.NODE_ENV !== 'production') {
    console.error(err);
  }

  res.status(500).json({
    error: 'An unexpected error occurred',
    code: ErrorCode.INTERNAL_ERROR,
  });
}

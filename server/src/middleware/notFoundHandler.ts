import type { Request, Response } from 'express';
import { ErrorCode } from '../lib/errors.js';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    error: 'Route not found',
    code: ErrorCode.NOT_FOUND,
  });
}

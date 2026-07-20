import type { Request, Response } from 'express';
import { commentService } from '../services/comment.service.js';
import type { CreateCommentBody } from '../validators/comment.schemas.js';

export async function createComment(
  _req: Request,
  res: Response,
): Promise<void> {
  const { ticketId } = res.locals.validated.params!;
  const body = res.locals.validated.body as CreateCommentBody;
  const comment = await commentService.create(ticketId, body);
  res.status(201).json({ data: comment });
}

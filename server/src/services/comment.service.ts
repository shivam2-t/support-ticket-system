import { AppError, ErrorCode } from '../lib/errors.js';
import { commentRepository } from '../repositories/comment.repository.js';
import { ticketRepository } from '../repositories/ticket.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import type { CommentDto } from '../types/ticket.types.js';
import type { CreateCommentBody } from '../validators/comment.schemas.js';

function toCommentDto(comment: {
  id: number;
  message: string;
  createdAt: Date;
  createdBy: { id: number; name: string };
}): CommentDto {
  return {
    id: comment.id,
    message: comment.message,
    createdBy: comment.createdBy,
    createdAt: comment.createdAt.toISOString(),
  };
}

export const commentService = {
  async create(
    ticketId: number,
    body: CreateCommentBody,
  ): Promise<CommentDto> {
    const ticket = await ticketRepository.findById(ticketId);
    if (!ticket) {
      throw new AppError('Ticket not found', 404, ErrorCode.TICKET_NOT_FOUND);
    }

    const user = await userRepository.findById(body.createdBy);
    if (!user) {
      throw new AppError('User not found', 400, ErrorCode.USER_NOT_FOUND, [
        { field: 'createdBy', message: `No user with id ${body.createdBy}` },
      ]);
    }

    const comment = await commentRepository.create({
      ticketId,
      message: body.message,
      createdById: body.createdBy,
    });

    return toCommentDto(comment);
  },
};

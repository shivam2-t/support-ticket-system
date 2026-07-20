import type { Comment, Ticket, User } from '@prisma/client';
import type {
  CommentDto,
  TicketDetailDto,
  TicketSummaryDto,
  TicketWithDescriptionDto,
  UserRef,
} from '../types/ticket.types.js';

type UserPick = Pick<User, 'id' | 'name'>;

type TicketWithRelations = Ticket & {
  createdBy: UserPick;
  assignedTo: UserPick | null;
};

type TicketWithComments = TicketWithRelations & {
  comments: Array<Comment & { createdBy: UserPick }>;
};

function toUserRef(user: UserPick): UserRef {
  return { id: user.id, name: user.name };
}

export function toTicketSummary(ticket: TicketWithRelations): TicketSummaryDto {
  return {
    id: ticket.id,
    title: ticket.title,
    priority: ticket.priority,
    status: ticket.status,
    assignedTo: ticket.assignedTo ? toUserRef(ticket.assignedTo) : null,
    createdBy: toUserRef(ticket.createdBy),
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
  };
}

export function toTicketWithDescription(
  ticket: TicketWithRelations,
): TicketWithDescriptionDto {
  return {
    ...toTicketSummary(ticket),
    description: ticket.description,
  };
}

function toCommentDto(comment: Comment & { createdBy: UserPick }): CommentDto {
  return {
    id: comment.id,
    message: comment.message,
    createdBy: toUserRef(comment.createdBy),
    createdAt: comment.createdAt.toISOString(),
  };
}

export function toTicketDetail(ticket: TicketWithComments): TicketDetailDto {
  return {
    ...toTicketSummary(ticket),
    description: ticket.description,
    comments: ticket.comments.map(toCommentDto),
  };
}

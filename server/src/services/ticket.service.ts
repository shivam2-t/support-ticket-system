import { AppError, ErrorCode } from '../lib/errors.js';
import { canTransition } from '../lib/statusTransitions.js';
import {
  toTicketDetail,
  toTicketSummary,
  toTicketWithDescription,
} from '../mappers/ticket.mapper.js';
import { ticketRepository } from '../repositories/ticket.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import type {
  PaginatedTickets,
  TicketDetailDto,
  TicketWithDescriptionDto,
} from '../types/ticket.types.js';
import type {
  ChangeStatusBody,
  CreateTicketBody,
  ListTicketsQuery,
  UpdateTicketBody,
  AssignTicketBody,
} from '../validators/ticket.schemas.js';

async function assertUserExists(
  userId: number,
  field: 'createdBy' | 'assignedTo',
): Promise<void> {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new AppError('User not found', 400, ErrorCode.USER_NOT_FOUND, [
      { field, message: `No user with id ${userId}` },
    ]);
  }
}

export const ticketService = {
  async list(query: ListTicketsQuery): Promise<PaginatedTickets> {
    const { tickets, total } = await ticketRepository.findMany({
      search: query.search,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });

    return {
      data: tickets.map(toTicketSummary),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
      },
    };
  },

  async getById(id: number): Promise<TicketDetailDto> {
    const ticket = await ticketRepository.findById(id);
    if (!ticket) {
      throw new AppError('Ticket not found', 404, ErrorCode.TICKET_NOT_FOUND);
    }
    return toTicketDetail(ticket);
  },

  async create(body: CreateTicketBody): Promise<TicketWithDescriptionDto> {
    await assertUserExists(body.createdBy, 'createdBy');

    if (body.assignedTo != null) {
      await assertUserExists(body.assignedTo, 'assignedTo');
    }

    const ticket = await ticketRepository.create({
      title: body.title,
      description: body.description,
      priority: body.priority,
      createdById: body.createdBy,
      assignedToId: body.assignedTo ?? null,
    });

    return toTicketWithDescription(ticket);
  },

  async update(
    id: number,
    body: UpdateTicketBody,
  ): Promise<TicketWithDescriptionDto> {
    const existing = await ticketRepository.findById(id);
    if (!existing) {
      throw new AppError('Ticket not found', 404, ErrorCode.TICKET_NOT_FOUND);
    }

    const ticket = await ticketRepository.update(id, body);
    return toTicketWithDescription(ticket);
  },

  async changeStatus(
    id: number,
    body: ChangeStatusBody,
  ): Promise<TicketWithDescriptionDto> {
    const existing = await ticketRepository.findById(id);
    if (!existing) {
      throw new AppError('Ticket not found', 404, ErrorCode.TICKET_NOT_FOUND);
    }

    if (!canTransition(existing.status, body.status)) {
      throw new AppError(
        `Cannot transition from ${existing.status} to ${body.status}`,
        409,
        ErrorCode.INVALID_STATUS_TRANSITION,
        [
          { field: 'currentStatus', message: existing.status },
          { field: 'requestedStatus', message: body.status },
        ],
      );
    }

    const ticket = await ticketRepository.updateStatus(id, body.status);
    return toTicketWithDescription(ticket);
  },

  async assign(
    id: number,
    body: AssignTicketBody,
  ): Promise<TicketWithDescriptionDto> {
    const existing = await ticketRepository.findById(id);
    if (!existing) {
      throw new AppError('Ticket not found', 404, ErrorCode.TICKET_NOT_FOUND);
    }

    if (body.assignedTo != null) {
      await assertUserExists(body.assignedTo, 'assignedTo');
    }

    const ticket = await ticketRepository.updateAssignee(id, body.assignedTo);
    return toTicketWithDescription(ticket);
  },
};

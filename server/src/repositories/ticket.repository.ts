import type { Prisma, TicketPriority, TicketStatus } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

const userSelect = { id: true, name: true } as const;

const ticketInclude = {
  createdBy: { select: userSelect },
  assignedTo: { select: userSelect },
} as const;

const ticketDetailInclude = {
  ...ticketInclude,
  comments: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      createdBy: { select: userSelect },
    },
  },
} as const;

export interface ListTicketsFilters {
  search?: string;
  status?: TicketStatus;
  page: number;
  limit: number;
}

function buildWhereClause(filters: ListTicketsFilters): Prisma.TicketWhereInput {
  const conditions: Prisma.TicketWhereInput[] = [];

  if (filters.status) {
    conditions.push({ status: filters.status });
  }

  if (filters.search) {
    conditions.push({
      OR: [
        { title: { contains: filters.search } },
        { description: { contains: filters.search } },
      ],
    });
  }

  if (conditions.length === 0) {
    return {};
  }

  if (conditions.length === 1) {
    return conditions[0]!;
  }

  return { AND: conditions };
}

export const ticketRepository = {
  async findMany(filters: ListTicketsFilters) {
    const where = buildWhereClause(filters);

    const skip = (filters.page - 1) * filters.limit;

    const [tickets, total] = await Promise.all([
      prisma.ticket.findMany({
        where,
        include: ticketInclude,
        orderBy: { createdAt: 'desc' },
        skip,
        take: filters.limit,
      }),
      prisma.ticket.count({ where }),
    ]);

    return { tickets, total };
  },

  findById(id: number) {
    return prisma.ticket.findUnique({
      where: { id },
      include: ticketDetailInclude,
    });
  },

  create(data: {
    title: string;
    description: string;
    priority: TicketPriority;
    createdById: number;
    assignedToId: number | null;
  }) {
    return prisma.ticket.create({
      data: {
        title: data.title,
        description: data.description,
        priority: data.priority,
        createdById: data.createdById,
        assignedToId: data.assignedToId,
        status: 'open',
      },
      include: ticketInclude,
    });
  },

  update(
    id: number,
    data: Partial<{
      title: string;
      description: string;
      priority: TicketPriority;
    }>,
  ) {
    const updateData: Prisma.TicketUpdateInput = {};

    if (data.title !== undefined) {
      updateData.title = data.title;
    }
    if (data.description !== undefined) {
      updateData.description = data.description;
    }
    if (data.priority !== undefined) {
      updateData.priority = data.priority;
    }

    return prisma.ticket.update({
      where: { id },
      data: updateData,
      include: ticketInclude,
    });
  },

  updateStatus(id: number, status: TicketStatus) {
    return prisma.ticket.update({
      where: { id },
      data: { status },
      include: ticketInclude,
    });
  },

  updateAssignee(id: number, assignedToId: number | null) {
    return prisma.ticket.update({
      where: { id },
      data: { assignedToId },
      include: ticketInclude,
    });
  },
};

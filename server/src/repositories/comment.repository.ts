import { prisma } from '../lib/prisma.js';

const userSelect = { id: true, name: true } as const;

export const commentRepository = {
  create(data: {
    ticketId: number;
    message: string;
    createdById: number;
  }) {
    return prisma.comment.create({
      data: {
        ticketId: data.ticketId,
        message: data.message,
        createdById: data.createdById,
      },
      include: {
        createdBy: { select: userSelect },
      },
    });
  },
};

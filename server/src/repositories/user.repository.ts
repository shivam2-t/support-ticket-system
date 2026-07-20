import { prisma } from '../lib/prisma.js';

export const userRepository = {
  findById(id: number) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
  },
};

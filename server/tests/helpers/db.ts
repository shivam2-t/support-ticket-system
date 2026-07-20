import { beforeEach } from 'vitest';
import { TicketPriority, TicketStatus, UserRole } from '@prisma/client';
import { prisma } from '../../src/lib/prisma.js';

export async function resetDatabase(): Promise<void> {
  await prisma.comment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.user.deleteMany();
}

export async function seedTestData(): Promise<{
  alice: { id: number };
  bob: { id: number };
  carol: { id: number };
  openTicket: { id: number };
  inProgressTicket: { id: number };
  resolvedTicket: { id: number };
}> {
  const alice = await prisma.user.create({
    data: {
      name: 'Alice Agent',
      email: 'alice@test.example.com',
      role: UserRole.agent,
    },
  });

  const bob = await prisma.user.create({
    data: {
      name: 'Bob Admin',
      email: 'bob@test.example.com',
      role: UserRole.admin,
    },
  });

  const carol = await prisma.user.create({
    data: {
      name: 'Carol Customer',
      email: 'carol@test.example.com',
      role: UserRole.customer,
    },
  });

  const openTicket = await prisma.ticket.create({
    data: {
      title: 'Login issue',
      description: 'Cannot log in with valid credentials',
      priority: TicketPriority.high,
      status: TicketStatus.open,
      createdById: carol.id,
      assignedToId: alice.id,
    },
  });

  const inProgressTicket = await prisma.ticket.create({
    data: {
      title: 'Billing question',
      description: 'Invoice total mismatch on login page',
      priority: TicketPriority.medium,
      status: TicketStatus.in_progress,
      createdById: carol.id,
      assignedToId: alice.id,
    },
  });

  const resolvedTicket = await prisma.ticket.create({
    data: {
      title: 'Feature request',
      description: 'Export to CSV from dashboard',
      priority: TicketPriority.low,
      status: TicketStatus.resolved,
      createdById: carol.id,
      assignedToId: bob.id,
    },
  });

  await prisma.ticket.create({
    data: {
      title: 'Duplicate account',
      description: 'Two accounts after email change',
      priority: TicketPriority.low,
      status: TicketStatus.closed,
      createdById: carol.id,
      assignedToId: bob.id,
    },
  });

  await prisma.ticket.create({
    data: {
      title: 'Spam report',
      description: 'Unsolicited messages reported',
      priority: TicketPriority.critical,
      status: TicketStatus.cancelled,
      createdById: carol.id,
      assignedToId: null,
    },
  });

  await prisma.comment.create({
    data: {
      ticketId: openTicket.id,
      message: 'Investigating now.',
      createdById: alice.id,
    },
  });

  return {
    alice: { id: alice.id },
    bob: { id: bob.id },
    carol: { id: carol.id },
    openTicket: { id: openTicket.id },
    inProgressTicket: { id: inProgressTicket.id },
    resolvedTicket: { id: resolvedTicket.id },
  };
}

beforeEach(async () => {
  await resetDatabase();
  await seedTestData();
});

import { config } from 'dotenv';
import { resolve } from 'node:path';
import {
  PrismaClient,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '@prisma/client';

config({ path: resolve(process.cwd(), '../.env') });
config({ path: resolve(process.cwd(), '.env') });

const prisma = new PrismaClient();

const USERS = [
  {
    email: 'alice@example.com',
    name: 'Alice Agent',
    role: UserRole.agent,
  },
  {
    email: 'bob@example.com',
    name: 'Bob Admin',
    role: UserRole.admin,
  },
  {
    email: 'carol@example.com',
    name: 'Carol Customer',
    role: UserRole.customer,
  },
] as const;

const TICKETS = [
  {
    title: 'Login issue',
    description: 'Cannot log in with correct credentials.',
    status: TicketStatus.open,
    priority: TicketPriority.high,
    assigneeEmail: 'alice@example.com',
    creatorEmail: 'carol@example.com',
  },
  {
    title: 'Billing question',
    description: 'Invoice total does not match the subscription plan.',
    status: TicketStatus.in_progress,
    priority: TicketPriority.medium,
    assigneeEmail: 'alice@example.com',
    creatorEmail: 'carol@example.com',
  },
  {
    title: 'Feature request',
    description: 'Request export to CSV from the dashboard.',
    status: TicketStatus.resolved,
    priority: TicketPriority.low,
    assigneeEmail: 'bob@example.com',
    creatorEmail: 'carol@example.com',
  },
  {
    title: 'Duplicate account',
    description: 'Customer has two accounts after email change.',
    status: TicketStatus.closed,
    priority: TicketPriority.low,
    assigneeEmail: 'bob@example.com',
    creatorEmail: 'carol@example.com',
  },
  {
    title: 'Spam report',
    description: 'User reported unsolicited messages in the inbox.',
    status: TicketStatus.cancelled,
    priority: TicketPriority.critical,
    assigneeEmail: null,
    creatorEmail: 'carol@example.com',
  },
] as const;

const COMMENTS = [
  {
    ticketTitle: 'Login issue',
    authorEmail: 'alice@example.com',
    message: 'Investigating now. Can you confirm the browser and OS?',
  },
  {
    ticketTitle: 'Login issue',
    authorEmail: 'carol@example.com',
    message: 'Using Chrome on Windows 11. Issue started this morning.',
  },
  {
    ticketTitle: 'Billing question',
    authorEmail: 'alice@example.com',
    message: 'Pulled billing history — reviewing the proration line items.',
  },
] as const;

async function main(): Promise<void> {
  const usersByEmail = new Map<string, { id: number; email: string }>();

  for (const user of USERS) {
    const record = await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        role: user.role,
      },
      create: {
        name: user.name,
        email: user.email,
        role: user.role,
      },
      select: { id: true, email: true },
    });
    usersByEmail.set(record.email, record);
  }

  for (const ticket of TICKETS) {
    const createdBy = usersByEmail.get(ticket.creatorEmail);
    if (!createdBy) {
      throw new Error(`Seed user not found: ${ticket.creatorEmail}`);
    }

    const assignedTo = ticket.assigneeEmail
      ? usersByEmail.get(ticket.assigneeEmail)
      : null;

    if (ticket.assigneeEmail && !assignedTo) {
      throw new Error(`Seed assignee not found: ${ticket.assigneeEmail}`);
    }

    const existing = await prisma.ticket.findFirst({
      where: { title: ticket.title },
    });

    if (existing) {
      await prisma.ticket.update({
        where: { id: existing.id },
        data: {
          description: ticket.description,
          status: ticket.status,
          priority: ticket.priority,
          assignedToId: assignedTo?.id ?? null,
          createdById: createdBy.id,
        },
      });
    } else {
      await prisma.ticket.create({
        data: {
          title: ticket.title,
          description: ticket.description,
          status: ticket.status,
          priority: ticket.priority,
          assignedToId: assignedTo?.id ?? null,
          createdById: createdBy.id,
        },
      });
    }
  }

  for (const comment of COMMENTS) {
    const ticket = await prisma.ticket.findFirst({
      where: { title: comment.ticketTitle },
    });
    const author = usersByEmail.get(comment.authorEmail);

    if (!ticket) {
      throw new Error(`Seed ticket not found: ${comment.ticketTitle}`);
    }
    if (!author) {
      throw new Error(`Seed comment author not found: ${comment.authorEmail}`);
    }

    const existing = await prisma.comment.findFirst({
      where: {
        ticketId: ticket.id,
        message: comment.message,
      },
    });

    if (!existing) {
      await prisma.comment.create({
        data: {
          ticketId: ticket.id,
          createdById: author.id,
          message: comment.message,
        },
      });
    }
  }

  const [userCount, ticketCount, commentCount] = await Promise.all([
    prisma.user.count(),
    prisma.ticket.count(),
    prisma.comment.count(),
  ]);

  console.log(
    `Seed complete: ${userCount} users, ${ticketCount} tickets, ${commentCount} comments`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

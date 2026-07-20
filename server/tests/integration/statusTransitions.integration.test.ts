import { TicketStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { prisma } from '../../src/lib/prisma.js';
import '../helpers/db.js';

const app = createApp();

const VALID_TRANSITIONS: Array<{ from: TicketStatus; to: TicketStatus }> = [
  { from: TicketStatus.open, to: TicketStatus.in_progress },
  { from: TicketStatus.in_progress, to: TicketStatus.resolved },
  { from: TicketStatus.resolved, to: TicketStatus.closed },
  { from: TicketStatus.open, to: TicketStatus.cancelled },
  { from: TicketStatus.in_progress, to: TicketStatus.cancelled },
];

const INVALID_TRANSITIONS: Array<{ from: TicketStatus; to: TicketStatus }> = [
  { from: TicketStatus.open, to: TicketStatus.resolved },
  { from: TicketStatus.open, to: TicketStatus.closed },
  { from: TicketStatus.resolved, to: TicketStatus.in_progress },
  { from: TicketStatus.closed, to: TicketStatus.open },
  { from: TicketStatus.cancelled, to: TicketStatus.open },
];

async function getTicketIdByStatus(status: TicketStatus): Promise<number> {
  const ticket = await prisma.ticket.findFirst({
    where: { status },
    select: { id: true },
  });

  if (!ticket) {
    throw new Error(`Seed data missing ticket with status ${status}`);
  }

  return ticket.id;
}

async function getTicketStatusFromDb(ticketId: number): Promise<TicketStatus> {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { status: true },
  });

  if (!ticket) {
    throw new Error(`Ticket ${ticketId} not found in database`);
  }

  return ticket.status;
}

describe('PATCH /api/tickets/:id/status (integration)', () => {
  describe('valid transitions', () => {
    it.each(VALID_TRANSITIONS)(
      'returns 200 and persists $from -> $to',
      async ({ from, to }) => {
        const ticketId = await getTicketIdByStatus(from);

        const res = await request(app)
          .patch(`/api/tickets/${ticketId}/status`)
          .send({ status: to });

        expect(res.status).toBe(200);
        expect(res.body.data.status).toBe(to);
        expect(await getTicketStatusFromDb(ticketId)).toBe(to);
      },
    );
  });

  describe('invalid transitions', () => {
    it.each(INVALID_TRANSITIONS)(
      'returns 409 for $from -> $to and does not modify database state',
      async ({ from, to }) => {
        const ticketId = await getTicketIdByStatus(from);
        const statusBefore = await getTicketStatusFromDb(ticketId);

        const res = await request(app)
          .patch(`/api/tickets/${ticketId}/status`)
          .send({ status: to });

        expect(res.status).toBe(409);
        expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
        expect(res.body.error).toMatch(
          new RegExp(`Cannot transition from ${from} to ${to}`),
        );
        expect(res.body.details).toEqual(
          expect.arrayContaining([
            { field: 'currentStatus', message: from },
            { field: 'requestedStatus', message: to },
          ]),
        );
        expect(await getTicketStatusFromDb(ticketId)).toBe(statusBefore);
      },
    );

    it('returns 409 for transition to the same status and does not modify database state', async () => {
      const ticketId = await getTicketIdByStatus(TicketStatus.open);
      const statusBefore = await getTicketStatusFromDb(ticketId);

      const res = await request(app)
        .patch(`/api/tickets/${ticketId}/status`)
        .send({ status: TicketStatus.open });

      expect(res.status).toBe(409);
      expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
      expect(res.body.details).toEqual(
        expect.arrayContaining([
          { field: 'currentStatus', message: TicketStatus.open },
          { field: 'requestedStatus', message: TicketStatus.open },
        ]),
      );
      expect(await getTicketStatusFromDb(ticketId)).toBe(statusBefore);
    });
  });

  describe('validation errors', () => {
    it('returns 400 for invalid status value and does not modify database state', async () => {
      const ticketId = await getTicketIdByStatus(TicketStatus.open);
      const statusBefore = await getTicketStatusFromDb(ticketId);

      const res = await request(app)
        .patch(`/api/tickets/${ticketId}/status`)
        .send({ status: 'not-a-valid-status' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
      expect(res.body.details).toBeDefined();
      expect(await getTicketStatusFromDb(ticketId)).toBe(statusBefore);
    });
  });

  describe('not found', () => {
    it('returns 404 for nonexistent ticket', async () => {
      const res = await request(app)
        .patch('/api/tickets/99999/status')
        .send({ status: TicketStatus.in_progress });

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('TICKET_NOT_FOUND');
    });
  });
});

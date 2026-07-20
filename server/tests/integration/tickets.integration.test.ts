import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import '../helpers/db.js';

const app = createApp();

describe('Tickets API', () => {
  describe('GET /api/tickets', () => {
    it('returns paginated tickets with creator and assignee', async () => {
      const res = await request(app).get('/api/tickets');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(5);
      expect(res.body.meta).toEqual({
        page: 1,
        limit: 20,
        total: 5,
      });
      expect(res.body.data[0]).toMatchObject({
        title: expect.any(String),
        createdBy: { id: expect.any(Number), name: expect.any(String) },
      });
    });

    it('filters by keyword in title or description', async () => {
      const res = await request(app).get('/api/tickets?search=login');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      const titles = res.body.data.map((ticket: { title: string }) => ticket.title);
      expect(titles).toContain('Login issue');
      expect(titles).toContain('Billing question');
    });

    it('filters by exact status', async () => {
      const res = await request(app).get('/api/tickets?status=open');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].status).toBe('open');
    });

    it('combines search and status filters', async () => {
      const res = await request(app).get(
        '/api/tickets?search=login&status=open',
      );

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].title).toBe('Login issue');
    });

    it('returns validation error for invalid status', async () => {
      const res = await request(app).get('/api/tickets?status=invalid');

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/tickets', () => {
    it('creates a ticket with status open', async () => {
      const users = await request(app).get('/api/tickets');
      const carolId = users.body.data.find(
        (ticket: { createdBy: { name: string } }) =>
          ticket.createdBy.name === 'Carol Customer',
      ).createdBy.id;

      const res = await request(app).post('/api/tickets').send({
        title: 'New ticket',
        description: 'A new support request',
        priority: 'high',
        createdBy: carolId,
        assignedTo: null,
      });

      expect(res.status).toBe(201);
      expect(res.body.data).toMatchObject({
        title: 'New ticket',
        description: 'A new support request',
        status: 'open',
        priority: 'high',
        assignedTo: null,
        createdBy: { id: carolId, name: 'Carol Customer' },
      });
    });

    it('rejects missing required fields', async () => {
      const res = await request(app).post('/api/tickets').send({
        title: '',
        description: 'Missing title',
        priority: 'high',
        createdBy: 1,
      });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('rejects unknown createdBy user', async () => {
      const res = await request(app).post('/api/tickets').send({
        title: 'Valid title',
        description: 'Valid description',
        priority: 'low',
        createdBy: 99999,
      });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('USER_NOT_FOUND');
    });

    it('rejects status in request body', async () => {
      const list = await request(app).get('/api/tickets');
      const carolId = list.body.data[0].createdBy.id;

      const res = await request(app).post('/api/tickets').send({
        title: 'Valid title',
        description: 'Valid description',
        priority: 'low',
        createdBy: carolId,
        status: 'closed',
      });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/tickets/:id', () => {
    it('returns ticket detail with comments', async () => {
      const list = await request(app).get('/api/tickets?status=open');
      const ticketId = list.body.data[0].id;

      const res = await request(app).get(`/api/tickets/${ticketId}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        id: ticketId,
        title: 'Login issue',
        description: expect.any(String),
        comments: [
          {
            message: 'Investigating now.',
            createdBy: { name: 'Alice Agent' },
          },
        ],
      });
    });

    it('returns 404 for missing ticket', async () => {
      const res = await request(app).get('/api/tickets/99999');

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('TICKET_NOT_FOUND');
    });

    it('returns validation error for invalid id', async () => {
      const res = await request(app).get('/api/tickets/not-a-number');

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('PATCH /api/tickets/:id', () => {
    it('updates mutable fields', async () => {
      const list = await request(app).get('/api/tickets?status=open');
      const ticketId = list.body.data[0].id;

      const res = await request(app)
        .patch(`/api/tickets/${ticketId}`)
        .send({ title: 'Updated login issue', priority: 'critical' });

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        title: 'Updated login issue',
        priority: 'critical',
        status: 'open',
        description: expect.any(String),
      });
    });

    it('rejects empty update body', async () => {
      const list = await request(app).get('/api/tickets?status=open');
      const ticketId = list.body.data[0].id;

      const res = await request(app).patch(`/api/tickets/${ticketId}`).send({});

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('rejects status in update body', async () => {
      const list = await request(app).get('/api/tickets?status=open');
      const ticketId = list.body.data[0].id;

      const res = await request(app)
        .patch(`/api/tickets/${ticketId}`)
        .send({ status: 'closed' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');

      const after = await request(app).get(`/api/tickets/${ticketId}`);
      expect(after.body.data.status).toBe('open');
    });

    it('returns 404 for missing ticket', async () => {
      const res = await request(app)
        .patch('/api/tickets/99999')
        .send({ title: 'Nope' });

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('TICKET_NOT_FOUND');
    });
  });
});

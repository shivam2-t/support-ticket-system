import { Router } from 'express';
import {
  changeTicketStatus,
  createTicket,
  getTicketById,
  listTickets,
  updateTicket,
} from '../controllers/ticket.controller.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.schemas.js';
import {
  changeStatusBodySchema,
  createTicketBodySchema,
  listTicketsQuerySchema,
  updateTicketBodySchema,
} from '../validators/ticket.schemas.js';

export const ticketRouter = Router();

ticketRouter.get('/', validate({ query: listTicketsQuerySchema }), listTickets);

ticketRouter.post(
  '/',
  validate({ body: createTicketBodySchema }),
  createTicket,
);

ticketRouter.get(
  '/:id',
  validate({ params: idParamSchema }),
  getTicketById,
);

ticketRouter.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: changeStatusBodySchema }),
  changeTicketStatus,
);

ticketRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateTicketBodySchema }),
  updateTicket,
);

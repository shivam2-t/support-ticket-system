import { Router } from 'express';
import {
  changeTicketStatus,
  createTicket,
  getTicketById,
  listTickets,
  updateTicket,
  assignTicket,
} from '../controllers/ticket.controller.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema, ticketIdParamSchema } from '../validators/common.schemas.js';
import {
  changeStatusBodySchema,
  createTicketBodySchema,
  listTicketsQuerySchema,
  updateTicketBodySchema,
  assignTicketBodySchema,
} from '../validators/ticket.schemas.js';
import { createCommentBodySchema } from '../validators/comment.schemas.js';
import { createComment } from '../controllers/comment.controller.js';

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
  '/:id/assign',
  validate({ params: idParamSchema, body: assignTicketBodySchema }),
  assignTicket,
);

ticketRouter.post(
  '/:ticketId/comments',
  validate({ params: ticketIdParamSchema, body: createCommentBodySchema }),
  createComment,
);

ticketRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateTicketBodySchema }),
  updateTicket,
);

import type { IdParam } from '../validators/common.schemas.js';
import type {
  ChangeStatusBody,
  CreateTicketBody,
  ListTicketsQuery,
  UpdateTicketBody,
} from '../validators/ticket.schemas.js';

declare global {
  namespace Express {
    interface Locals {
      validated: {
        body?: CreateTicketBody | UpdateTicketBody | ChangeStatusBody;
        query?: ListTicketsQuery;
        params?: IdParam;
      };
    }
  }
}

export {};

import type { Request, Response } from 'express';
import { ticketService } from '../services/ticket.service.js';
import type { CreateTicketBody, UpdateTicketBody, ChangeStatusBody, AssignTicketBody } from '../validators/ticket.schemas.js';

export async function listTickets(_req: Request, res: Response): Promise<void> {
  const query = res.locals.validated.query!;
  const result = await ticketService.list(query);
  res.status(200).json(result);
}

export async function getTicketById(
  _req: Request,
  res: Response,
): Promise<void> {
  const { id } = res.locals.validated.params!;
  const ticket = await ticketService.getById(id);
  res.status(200).json({ data: ticket });
}

export async function createTicket(
  _req: Request,
  res: Response,
): Promise<void> {
  const body = res.locals.validated.body as CreateTicketBody;
  const ticket = await ticketService.create(body);
  res.status(201).json({ data: ticket });
}

export async function updateTicket(
  _req: Request,
  res: Response,
): Promise<void> {
  const { id } = res.locals.validated.params!;
  const body = res.locals.validated.body as UpdateTicketBody;
  const ticket = await ticketService.update(id, body);
  res.status(200).json({ data: ticket });
}

export async function changeTicketStatus(
  _req: Request,
  res: Response,
): Promise<void> {
  const { id } = res.locals.validated.params!;
  const body = res.locals.validated.body as ChangeStatusBody;
  const ticket = await ticketService.changeStatus(id, body);
  res.status(200).json({ data: ticket });
}

export async function assignTicket(
  _req: Request,
  res: Response,
): Promise<void> {
  const { id } = res.locals.validated.params!;
  const body = res.locals.validated.body as AssignTicketBody;
  const ticket = await ticketService.assign(id, body);
  res.status(200).json({ data: ticket });
}

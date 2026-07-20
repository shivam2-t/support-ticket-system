import { TicketPriority, TicketStatus } from '@prisma/client';
import { z } from 'zod';

const trimmedString = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

export const listTicketsQuerySchema = z.object({
  search: z
    .string()
    .max(100, 'Search must be at most 100 characters')
    .optional()
    .transform((value) => (value === '' ? undefined : value)),
  status: z.nativeEnum(TicketStatus).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListTicketsQuery = z.infer<typeof listTicketsQuerySchema>;

export const createTicketBodySchema = z
  .object({
    title: trimmedString(1, 200, 'Title'),
    description: trimmedString(1, 5000, 'Description'),
    priority: z.nativeEnum(TicketPriority, {
      errorMap: () => ({ message: 'Invalid enum value' }),
    }),
    createdBy: z.number().int().positive(),
    assignedTo: z.number().int().positive().nullable().optional(),
  })
  .strict();

export type CreateTicketBody = z.infer<typeof createTicketBodySchema>;

export const updateTicketBodySchema = z
  .object({
    title: trimmedString(1, 200, 'Title').optional(),
    description: trimmedString(1, 5000, 'Description').optional(),
    priority: z
      .nativeEnum(TicketPriority, {
        errorMap: () => ({ message: 'Invalid enum value' }),
      })
      .optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.priority !== undefined,
    {
      message: 'At least one field required',
      path: ['body'],
    },
  );

export type UpdateTicketBody = z.infer<typeof updateTicketBodySchema>;

export const changeStatusBodySchema = z
  .object({
    status: z.nativeEnum(TicketStatus, {
      errorMap: () => ({ message: 'Invalid enum value' }),
    }),
  })
  .strict();

export type ChangeStatusBody = z.infer<typeof changeStatusBodySchema>;

export const assignTicketBodySchema = z
  .object({
    assignedTo: z.number().int().positive().nullable(),
  })
  .strict();

export type AssignTicketBody = z.infer<typeof assignTicketBodySchema>;

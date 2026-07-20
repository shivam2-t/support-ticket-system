import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.coerce
    .number({ invalid_type_error: 'Expected positive integer' })
    .int('Expected positive integer')
    .positive('Expected positive integer'),
});

export const ticketIdParamSchema = z.object({
  ticketId: z.coerce
    .number({ invalid_type_error: 'Expected positive integer' })
    .int('Expected positive integer')
    .positive('Expected positive integer'),
});

export type IdParam = z.infer<typeof idParamSchema>;
export type TicketIdParam = z.infer<typeof ticketIdParamSchema>;

import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

/**
 * Shared Zod + React Hook Form resolver setup for ticket forms (used in a later step).
 */
export const ticketFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(200, 'Title must be at most 200 characters'),
  description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .max(5000, 'Description must be at most 5000 characters'),
  priority: z.enum(['low', 'medium', 'high', 'critical'], {
    errorMap: () => ({ message: 'Invalid enum value' }),
  }),
  createdBy: z
    .number({
      required_error: 'Created by is required',
      invalid_type_error: 'Created by is required',
    })
    .int()
    .positive('Created by is required'),
  assignedTo: z.number().int().positive().nullable().optional(),
});

export type TicketFormValues = z.infer<typeof ticketFormSchema>;

export const ticketFormResolver = zodResolver(ticketFormSchema);

export const ticketEditSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().trim().min(1, 'Description is required').max(5000),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
});

export type TicketEditValues = z.infer<typeof ticketEditSchema>;

export const ticketEditResolver = zodResolver(ticketEditSchema);

export const commentFormSchema = z.object({
  message: z.string().trim().min(1, 'Comment is required').max(2000),
});

export type CommentFormValues = z.infer<typeof commentFormSchema>;

export const commentFormResolver = zodResolver(commentFormSchema);

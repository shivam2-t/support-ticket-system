import { z } from 'zod';

const trimmedString = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

export const createCommentBodySchema = z
  .object({
    message: trimmedString(1, 2000, 'Message'),
    createdBy: z.number().int().positive(),
  })
  .strict();

export type CreateCommentBody = z.infer<typeof createCommentBodySchema>;

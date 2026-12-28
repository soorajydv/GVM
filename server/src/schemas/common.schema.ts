import { z } from 'zod';

export const idParamsSchema = z.object({ id: z.coerce.number().int().positive() });

export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  search: z.string().trim().optional(),
});

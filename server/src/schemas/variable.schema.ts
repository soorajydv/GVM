import { z } from 'zod';

const attributes = {
  variableType: z.enum(['env_var', 'file']),
  protected: z.boolean(),
  masked: z.boolean(),
  raw: z.boolean(),
  environmentScope: z.string().trim().min(1, 'Environment scope is required').max(255),
  description: z.string().max(255, 'Description must be 255 characters or fewer'),
};

export const createVariableSchema = z.object({
  ...attributes,
  key: z
    .string()
    .max(255, 'Key must be 255 characters or fewer')
    .regex(/^[A-Za-z0-9_]+$/, 'Key can only contain letters, digits and underscores'),
  value: z.string(),
  hidden: z.boolean(),
});

/** Anything left out keeps its stored value. Imports send only `value`; hidden variables may omit it. */
export const updateVariableSchema = z.object({ ...attributes, value: z.string() }).partial();

export const variableParamsSchema = z.object({ key: z.string().min(1) });
export const variableScopeSchema = z.object({ scope: z.string().min(1), onlyScope: z.stringbool().default(false) });

export type CreateVariableInput = z.infer<typeof createVariableSchema>;
export type UpdateVariableInput = z.infer<typeof updateVariableSchema>;

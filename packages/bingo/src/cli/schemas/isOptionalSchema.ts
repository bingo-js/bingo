import type { z } from 'zod';

export const isOptionalSchema = (schema: z.ZodType): boolean => schema.safeParse(undefined).success;

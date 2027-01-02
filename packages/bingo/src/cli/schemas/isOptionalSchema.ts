import type { z } from 'zod';

/**
 * @remarks Parsing can run the schema's own functions, such as its transforms and refinements.
 */
export const isOptionalSchema = (schema: z.ZodType): boolean => schema.safeParse(undefined).success;

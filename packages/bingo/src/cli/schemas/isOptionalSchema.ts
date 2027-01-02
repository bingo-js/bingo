import type { z } from 'zod';

/**
 * @remarks Parsing can run the schema's own functions, such as its transforms and refinements.
 */
export const isOptionalSchema = async (schema: z.ZodType): Promise<boolean> =>
  (await schema.safeParseAsync(undefined)).success;

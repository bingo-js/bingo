import type { z } from 'zod';

export interface OmittedOption {
  defaultValue?: unknown;
  required: boolean;
}

export const checkOmittedOption = async (schema: z.ZodType): Promise<OmittedOption> => {
  const { data, success } = await schema.safeParseAsync(undefined);

  // Coercions can turn undefined into a value, such as "undefined", without it being a default.
  return !success || (data !== undefined && !schema._zod.optin)
    ? { required: true }
    : { defaultValue: data, required: false };
};

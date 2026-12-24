import * as fs from 'node:fs';

import type { z } from 'zod';

import { tryCatchError } from '../../utils/tryCatch.ts';
import { coerceValue } from '../parsers/parseZodArgs.ts';

export const validateNewDirectory = (value?: string): string | undefined => {
  return value && fs.existsSync(value)
    ? `That directory already exists. Please choose another one.`
    : validateText(value);
};

/**
 * @returns Why a value doesn't match a schema, if it doesn't.
 */
export const getComplaint = async (
  schema: z.ZodType,
  value: unknown,
): Promise<string | undefined> => {
  const result = await tryCatchError(schema.safeParseAsync(value));

  return result instanceof Error ? result.message : result.error?.issues[0].message;
};

export const validatorFromSchema = (schema: z.ZodType) => {
  return async (text?: string): Promise<string | undefined> => {
    const complaint = validateText(text);
    if (complaint) {
      return complaint;
    }

    // Transforms inside a union may throw while finding which type to coerce to.
    const coerced = await tryCatchError(coerceValue(schema, text));

    return coerced instanceof Error ? coerced.message : await getComplaint(schema, coerced);
  };
};

const validateText = (value?: string): string | undefined => {
  if (!value) {
    return 'Please enter a value.';
  }
};

import * as fs from 'node:fs';

import type { z } from 'zod';

import { tryCatchError } from '../../utils/tryCatch.ts';

export const validateNewDirectory = (value?: string): string | undefined => {
  return value && fs.existsSync(value)
    ? `That directory already exists. Please choose another one.`
    : validateText(value);
};

export const validateNumber = (value?: string): string | undefined => {
  if (value !== undefined && Number.isNaN(Number(value))) {
    return 'Please enter a numeric value.';
  }
};

export const validatorFromSchema = (
  schema: z.ZodType,
  coerce: (value?: string) => unknown = (value) => value,
) => {
  return async (value?: string): Promise<string | undefined> => {
    const result = await tryCatchError(
      (async () => await schema.safeParseAsync(await coerce(value)))(),
    );

    return result instanceof Error
      ? result.message
      : (result.error?.issues[0].message ?? validateText(value));
  };
};

const validateText = (value?: string): string | undefined => {
  if (!value) {
    return 'Please enter a value.';
  }
};

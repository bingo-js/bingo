import * as fs from 'node:fs';

import type { z } from 'zod';

import { coerceValue } from '../parsers/parseZodArgs.ts';

export const validateNewDirectory = (value?: string): string | undefined => {
  return value && fs.existsSync(value)
    ? `That directory already exists. Please choose another one.`
    : validateText(value);
};

export const validatorFromSchema = (schema: z.ZodType) => {
  return async (value?: string): Promise<string | undefined> => {
    const complaint = validateText(value);
    if (complaint) {
      return complaint;
    }

    const { error } = await schema.safeParseAsync(await coerceValue(schema, value));

    return error?.issues[0].message;
  };
};

const validateText = (value?: string): string | undefined => {
  if (!value) {
    return 'Please enter a value.';
  }
};

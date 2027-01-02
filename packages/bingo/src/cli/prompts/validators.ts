import * as fs from 'node:fs';

import type { z } from 'zod';

import { coerceValue } from '../parsers/parseZodArgs.ts';

export const validateNewDirectory = (value?: string): string | undefined => {
  return value && fs.existsSync(value) ? validateExistingDirectory(value) : validateText(value);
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

const validateExistingDirectory = (directory: string): string | undefined => {
  try {
    return fs.readdirSync(directory).length
      ? 'That directory already has content in it. Please choose another one.'
      : undefined;
  } catch {
    // The path might be a file or a directory we don't have permission to read.
    return "That path can't be read as a directory. Please choose another one.";
  }
};

const validateText = (value?: string): string | undefined => {
  if (!value) {
    return 'Please enter a value.';
  }
};

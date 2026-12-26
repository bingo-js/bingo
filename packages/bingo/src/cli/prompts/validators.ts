import * as fs from 'node:fs';

import type { z } from 'zod';

export const validateNewDirectory = (value?: string): string | undefined => {
  return value && fs.existsSync(value) && !isEmptyDirectory(value)
    ? `That directory already exists. Please choose another one.`
    : validateText(value);
};

export const validateNumber = (value?: string): string | undefined => {
  if (value !== undefined && Number.isNaN(Number(value))) {
    return 'Please enter a numeric value.';
  }
};

export const validatorFromSchema = (schema: z.ZodType) => {
  return (value?: string): string | undefined => {
    return schema.safeParse(value).error?.issues[0].message ?? validateText(value);
  };
};

const isEmptyDirectory = (directory: string): boolean => {
  try {
    return !fs.readdirSync(directory).length;
  } catch {
    return false;
  }
};

const validateText = (value?: string): string | undefined => {
  if (!value) {
    return 'Please enter a value.';
  }
};

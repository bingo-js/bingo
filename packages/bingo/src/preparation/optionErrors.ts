import { z } from 'zod';

import type { AnyShape, InferredObject } from '../types/shapes.ts';
import { tryCatchSafe } from '../utils/tryCatch.ts';

/**
 * Describes why an option, or something needed to resolve options, can't be used.
 * @see {@link https://create.bingo/build/apis/resolve-options}
 */
export interface OptionError {
  /**
   * Full description of the problem.
   */
  message: string;

  /**
   * Name of the option, if the problem is specific to one.
   */
  option?: string;
}

export interface ValidatedOptions<OptionsShape extends AnyShape> {
  errors: Required<OptionError>[];

  /**
   * The provided values, with any that have errors set to undefined.
   */
  values: Partial<InferredObject<OptionsShape>>;
}

/**
 * Validates values that are typed as the schemas' outputs, such as those from a config file.
 * Any that are also in the already validated overrides aren't checked.
 */
export const validateOptions = async <OptionsShape extends AnyShape>(
  options: OptionsShape,
  values: object,
  source: string,
  overrides: object,
): Promise<ValidatedOptions<OptionsShape>> => {
  const errors: Required<OptionError>[] = [];
  const validated: Record<string, unknown> = {};

  for (const [option, value] of Object.entries(values)) {
    // Encoding checks a value against a schema's output. It throws for one-way transforms,
    // whose outputs can't be checked.
    const encoded =
      value === undefined || option in overrides || !(option in options)
        ? undefined
        : await tryCatchSafe(options[option].safeEncodeAsync(value));

    if (encoded?.error) {
      errors.push({
        message: `Invalid ${source} value for --${option}: ${encoded.error.issues.map(describeIssue).join('; ')}`,
        option,
      });
    }

    validated[option] = encoded?.error ? undefined : value;
  }

  return { errors, values: validated as Partial<InferredObject<OptionsShape>> };
};

export const joinOptionErrors = (errors: OptionError[]): string =>
  errors.map((error) => error.message).join('\n');

const describeIssue = ({ message, path }: z.core.$ZodIssue) =>
  path.length ? `${z.core.toDotPath(path)}: ${message}` : message;

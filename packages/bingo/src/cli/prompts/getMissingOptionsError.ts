import type { AnyShape } from '../../types/shapes.ts';
import { getSchemaDefaultValue } from '../../utils/getSchemaDefaultValue.ts';
import { isOptionalSchema } from '../schemas/isOptionalSchema.ts';

/**
 * @returns An error listing every required option that's missing and can't be prompted for, if any.
 */
export const getMissingOptionsError = (
  options: AnyShape,
  existing: Record<string, unknown>,
): Error | undefined => {
  if (process.stdin.isTTY) {
    return undefined;
  }

  const missing = Object.entries(options)
    .filter(
      ([key, schema]) =>
        existing[key] === undefined &&
        getSchemaDefaultValue(schema) === undefined &&
        !isOptionalSchema(schema),
    )
    .map(([key]) => `--${key}`);

  return missing.length
    ? new Error(
        `Missing required options: ${missing.join(', ')}. There's no terminal to prompt for them, so pass them as flags.`,
      )
    : undefined;
};

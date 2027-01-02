import type { AnyShape } from '../../types/shapes.ts';
import { isOptionalSchema } from '../schemas/isOptionalSchema.ts';

/**
 * @returns Names of the required options that don't have an existing value.
 */
export const getMissingOptionNames = (
  options: AnyShape,
  existing: Record<string, unknown>,
): string[] =>
  Object.entries(options)
    .filter(([key, schema]) => existing[key] === undefined && !isOptionalSchema(schema))
    .map(([key]) => key);

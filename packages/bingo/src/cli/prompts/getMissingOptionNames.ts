import type { AnyShape } from '../../types/shapes.ts';
import { isOptionalSchema } from '../schemas/isOptionalSchema.ts';

/**
 * @returns Names of the required options that don't have an existing value.
 */
export const getMissingOptionNames = async (
  options: AnyShape,
  existing: Record<string, unknown>,
): Promise<string[]> => {
  const missing: string[] = [];

  for (const [key, schema] of Object.entries(options)) {
    if (existing[key] === undefined && !(await isOptionalSchema(schema))) {
      missing.push(key);
    }
  }

  return missing;
};

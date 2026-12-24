import { z } from 'zod';

import type { AnyShape, InferredObject, ProvidedOptions } from '../types/shapes.ts';

/**
 * Runs provided options values through their schemas, including any transforms.
 * Options without a value are left out, and values without a schema are kept as-is.
 * @throws A ZodError if any value doesn't match its schema.
 */
export const parseOptions = async <OptionsShape extends AnyShape>(
  options: OptionsShape,
  provided: ProvidedOptions<OptionsShape>,
): Promise<Partial<InferredObject<OptionsShape>>> => {
  const schemas = Object.entries(options).filter(([key]) => provided[key] !== undefined);

  return (await z.looseObject(Object.fromEntries(schemas)).parseAsync(provided)) as Partial<
    InferredObject<OptionsShape>
  >;
};

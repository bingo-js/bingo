import { z } from 'zod';

import type { AnyShape, InferredObject, ProvidedOptions } from '../types/shapes.ts';

export const parseOptions = async <OptionsShape extends AnyShape>(
  options: OptionsShape,
  provided: ProvidedOptions<OptionsShape>,
): Promise<Partial<InferredObject<OptionsShape>>> => {
  // Bingo fills in the directory itself, such as with '.', which its schema might not allow.
  const schemas = Object.entries(options).filter(
    ([key]) => key !== 'directory' && provided[key] !== undefined,
  );

  return (await z.looseObject(Object.fromEntries(schemas)).parseAsync(provided)) as Partial<
    InferredObject<OptionsShape>
  >;
};

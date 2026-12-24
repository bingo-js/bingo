import { z } from 'zod';

import type { AnyShape, InferredObject, ProvidedOptions } from '../types/shapes.ts';

export const parseOptions = async <OptionsShape extends AnyShape>(
  options: OptionsShape,
  provided: ProvidedOptions<OptionsShape>,
): Promise<Partial<InferredObject<OptionsShape>>> => {
  const schemas = Object.entries(options).filter(([key]) => provided[key] !== undefined);

  return (await z.looseObject(Object.fromEntries(schemas)).parseAsync(provided)) as Partial<
    InferredObject<OptionsShape>
  >;
};

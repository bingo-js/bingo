import type { AnyShape } from '../../types/shapes.ts';
import type { Template } from '../../types/templates.ts';
import { tryCatchSafe } from '../../utils/tryCatch.ts';

/**
 * Bingo fills in the directory option itself, so its schema not allowing that isn't a user error.
 */
export const allowDirectoryOption = async <OptionsShape extends AnyShape, Refinements>(
  template: Template<OptionsShape, Refinements>,
  directory: string,
): Promise<Template<OptionsShape, Refinements>> => {
  const { directory: schema, ...options } = template.options as Partial<AnyShape>;
  const allowed = !schema || (await tryCatchSafe(schema.safeParseAsync(directory)))?.success;

  return allowed ? template : { ...template, options: options as OptionsShape };
};

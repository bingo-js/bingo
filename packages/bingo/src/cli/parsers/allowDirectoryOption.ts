import type { AnyShape } from '../../types/shapes.ts';
import type { Template } from '../../types/templates.ts';

/**
 * Bingo fills in the directory option itself, such as with '.' in transition mode.
 * If its schema doesn't allow that directory, this leaves out the schema so it isn't an error.
 */
export const allowDirectoryOption = async <OptionsShape extends AnyShape, Refinements>(
  template: Template<OptionsShape, Refinements>,
  directory: string,
): Promise<Template<OptionsShape, Refinements>> => {
  const { directory: schema, ...options } = template.options as Partial<AnyShape>;
  const parsed = await schema?.safeParseAsync(directory);

  return parsed?.success === false ? { ...template, options: options as OptionsShape } : template;
};

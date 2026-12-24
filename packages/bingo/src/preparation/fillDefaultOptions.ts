import type { AnyShape, InferredObject } from '../types/shapes.ts';
import { describeMissingOption, type OptionError } from './optionErrors.ts';

export const fillDefaultOptions = async <OptionsShape extends AnyShape>(
  shape: OptionsShape,
  values: Partial<InferredObject<OptionsShape>>,
): Promise<{ missing: OptionError[]; options: InferredObject<OptionsShape> }> => {
  const missing: OptionError[] = [];
  const options: Record<string, unknown> = {};

  for (const [option, schema] of Object.entries(shape)) {
    const value = (values as Record<string, unknown>)[option];
    if (value !== undefined) {
      options[option] = value;
      continue;
    }

    const { data, success } = await schema.safeParseAsync(undefined);

    // Coercions can turn undefined into a value, such as "undefined", without it being a default.
    if (!success || (data !== undefined && !schema._zod.optin)) {
      missing.push({ message: describeMissingOption(option), option });
    } else if (data !== undefined) {
      options[option] = data;
    }
  }

  return { missing, options: options as InferredObject<OptionsShape> };
};

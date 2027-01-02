import type { AnyShape, InferredObject } from '../types/shapes.ts';
import { checkOmittedOption } from './checkOmittedOption.ts';
import type { OptionError } from './optionErrors.ts';

export const fillDefaultOptions = async <OptionsShape extends AnyShape>(
  shape: OptionsShape,
  values: Record<string, unknown>,
): Promise<{ missing: OptionError[]; options: InferredObject<OptionsShape> }> => {
  const missing: OptionError[] = [];
  const options: Record<string, unknown> = {};

  for (const [option, schema] of Object.entries(shape)) {
    if (values[option] !== undefined) {
      options[option] = values[option];
      continue;
    }

    const { defaultValue, required } = await checkOmittedOption(schema);

    if (required) {
      missing.push({ message: `Missing required option: --${option}.`, option });
    } else if (defaultValue !== undefined) {
      options[option] = defaultValue;
    }
  }

  return { missing, options: options as InferredObject<OptionsShape> };
};

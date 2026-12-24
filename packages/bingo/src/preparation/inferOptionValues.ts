import { createDisplay } from '../contexts/createDisplay.ts';
import type { AnyShape, InferredObject } from '../types/shapes.ts';
import { type ValidatedOptions, validateOptions } from './optionErrors.ts';
import {
  type HasOptionsAndMaybePrepare,
  prepareOptions,
  type PrepareOptionsSettings,
} from './prepareOptions.ts';

export interface InferOptionValuesSettings<OptionsShape extends AnyShape> extends Omit<
  PrepareOptionsSettings<OptionsShape>,
  'existing'
> {
  config?: Partial<InferredObject<OptionsShape>> | undefined;
  directory: string;

  /**
   * Any validated flags, which may include ones that aren't template options.
   */
  flags: object;
}

/**
 * Merges option values in order of flags, then config file, then the template's prepare().
 */
export const inferOptionValues = async <OptionsShape extends AnyShape>(
  template: HasOptionsAndMaybePrepare<OptionsShape>,
  {
    config,
    directory,
    display = createDisplay(),
    flags,
    ...settings
  }: InferOptionValuesSettings<OptionsShape>,
): Promise<ValidatedOptions<OptionsShape>> => {
  const templateFlags = Object.fromEntries(
    Object.entries(flags).filter(([key]) => key in template.options),
  ) as Partial<InferredObject<OptionsShape>>;
  const existing = { ...config, ...templateFlags, directory };

  const prepared = await prepareOptions(template, { ...settings, directory, display, existing });

  const { errors, values } = await validateOptions(
    template.options,
    prepared,
    'inferred',
    existing,
  );
  const requiredErrors: typeof errors = [];

  for (const error of errors) {
    const { option } = error;

    // The CLI never prompts for optional options, so removing their values would lose them.
    if ((await template.options[option].safeParseAsync(undefined)).success) {
      display.log(error.message);
      values[option as keyof typeof values] = prepared[option];
    } else {
      requiredErrors.push(error);
    }
  }

  return { errors: requiredErrors, values };
};

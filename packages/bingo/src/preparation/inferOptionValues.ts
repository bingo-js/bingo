import { createDisplay } from '../contexts/createDisplay.ts';
import type { AnyShape, InferredObject } from '../types/shapes.ts';
import { type OptionError, type ValidatedOptions, validateOptions } from './optionErrors.ts';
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
 * Invalid values from prepare() are errors for required options, and otherwise logged and kept.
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

  const validated = await validateOptions(template.options, prepared, 'inferred', existing);
  const errors: Required<OptionError>[] = [];
  const kept: Record<string, unknown> = {};

  for (const error of validated.errors) {
    const { option } = error;

    if ((await template.options[option].safeParseAsync(undefined)).success) {
      display.log(error.message);
      kept[option] = (prepared as Record<string, unknown>)[option];
    } else {
      errors.push(error);
    }
  }

  return { errors, values: { ...validated.values, ...kept } };
};

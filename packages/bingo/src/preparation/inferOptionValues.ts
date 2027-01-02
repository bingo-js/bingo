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

export interface InferredOptionValues<
  OptionsShape extends AnyShape,
> extends ValidatedOptions<OptionsShape> {
  /**
   * The values before validation, including any that have errors.
   */
  prepared: Partial<InferredObject<OptionsShape>>;
}

/**
 * Merges option values in order of flags, then config file, then the template's prepare().
 */
export const inferOptionValues = async <OptionsShape extends AnyShape>(
  template: HasOptionsAndMaybePrepare<OptionsShape>,
  { config, directory, flags, ...settings }: InferOptionValuesSettings<OptionsShape>,
): Promise<InferredOptionValues<OptionsShape>> => {
  const templateFlags = Object.fromEntries(
    Object.entries(flags).filter(([key]) => key in template.options),
  ) as Partial<InferredObject<OptionsShape>>;
  const existing = { ...config, ...templateFlags, directory };
  const prepared = await prepareOptions(template, { ...settings, directory, existing });

  return {
    ...(await validateOptions(template.options, prepared, 'inferred', existing)),
    prepared,
  };
};

import type { AnyShape, InferredObject } from '../types/shapes.ts';
import { getInvalidOptions, omitErrored, type OptionError } from './optionErrors.ts';
import {
  type HasOptionsAndMaybePrepare,
  prepareOptions,
  type PrepareOptionsSettings,
} from './prepareOptions.ts';

export interface InferOptionValuesSettings<OptionsShape extends AnyShape> extends Omit<
  PrepareOptionsSettings<OptionsShape>,
  'existing'
> {
  /**
   * Any validated options from a config file.
   */
  config?: Partial<InferredObject<OptionsShape>> | undefined;

  directory: string;

  /**
   * Any validated flags, which may include ones that aren't template options.
   */
  flags: object;

  /**
   * Repository name to fall back to, if in setup mode.
   */
  repository?: string;
}

export interface InferredOptionValues<OptionsShape extends AnyShape> {
  /**
   * Any problems with values from the template's prepare().
   */
  errors: OptionError[];

  /**
   * All known valid values, without options that are missing or only have a schema default.
   */
  values: Partial<InferredObject<OptionsShape>>;
}

/**
 * Merges option values in order of flags, then config file, then the template's prepare().
 * This is shared by the CLI and resolveOptions() so that they find the same values.
 */
export const inferOptionValues = async <OptionsShape extends AnyShape>(
  template: HasOptionsAndMaybePrepare<OptionsShape>,
  { config, directory, flags, repository, ...settings }: InferOptionValuesSettings<OptionsShape>,
): Promise<InferredOptionValues<OptionsShape>> => {
  const existing = {
    ...config,
    ...Object.fromEntries(
      Object.entries(flags).filter(([key]) => Object.hasOwn(template.options, key)),
    ),
  } as Partial<InferredObject<OptionsShape>>;

  const prepared = await prepareOptions(template, {
    ...settings,
    directory,
    existing: { ...existing, directory },
  });

  // Bingo chose the directory and any fallback repository, so those aren't the template's errors.
  const errors = await getInvalidOptions(template.options, prepared, 'inferred', {
    ...existing,
    directory,
  });

  return {
    errors,
    values: {
      ...(repository !== undefined && { repository }),
      ...flags,
      ...omitErrored(prepared, errors),
    },
  };
};

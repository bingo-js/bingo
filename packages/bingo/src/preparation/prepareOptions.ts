import { allPropertiesLazy } from 'all-properties-lazy';
import { type CreatedDirectory, intake } from 'bingo-fs';
import type { BingoSystem } from 'bingo-systems';

import type { Display } from '../contexts/createDisplay.ts';
import { createSystemContextWithAuth } from '../contexts/createSystemContextWithAuth.ts';
import type { LazyOptionalOptions, OptionsContext } from '../types/options.ts';
import type { AnyShape, InferredObject, ProvidedOptions } from '../types/shapes.ts';
import { parseOptions } from './parseOptions.ts';

/**
 * Any object that has options, and optionally a prepare function.
 * This is commonly a Template, but can also be objects from custom engines.
 * @see {@link prepareOptions}
 * @see {@link http://create.bingo/build/apis/prepare-options}
 */
export interface HasOptionsAndMaybePrepare<OptionsShape extends AnyShape> {
  options: OptionsShape;
  prepare?: (
    context: OptionsContext<InferredObject<OptionsShape>>,
  ) => LazyOptionalOptions<Partial<InferredObject<OptionsShape>>>;
}

export interface PrepareOptionsSettings<
  OptionsShape extends AnyShape,
> extends Partial<BingoSystem> {
  directory?: string;
  display?: Display;

  /**
   * Any values explicitly provided by the user, as taken in by the options' schemas.
   */
  existing?: ProvidedOptions<OptionsShape>;
  files?: CreatedDirectory;
  offline?: boolean;
}

/**
 * Loads inferred values for any options not explicitly provided in settings,
 * if the base's prepare exists. Returns only the provided options otherwise.
 * Provided options are run through their schemas, including any transforms.
 * @see {@link http://create.bingo/build/apis/prepare-options}
 */
export const prepareOptions = async <OptionsShape extends AnyShape>(
  base: HasOptionsAndMaybePrepare<OptionsShape>,
  settings: PrepareOptionsSettings<OptionsShape> = {},
): Promise<Partial<InferredObject<OptionsShape>>> => {
  const existing = await parseOptions(base.options, settings.existing ?? {});
  if (!base.prepare) {
    return existing;
  }

  const directory = settings.directory ?? '.';
  const system = await createSystemContextWithAuth({
    directory,
    ...settings,
  });

  const files =
    settings.files ??
    ((await intake(directory, {
      exclude: /node_modules|^\.git$/,
    })) as CreatedDirectory);

  return (await allPropertiesLazy({
    ...base.prepare({
      files,
      log: system.display.log,
      options: existing,
      ...system,
    }),
    ...existing,
  })) as Partial<InferredObject<OptionsShape>>;
};

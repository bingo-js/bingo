import { allPropertiesLazy, type AwaitedLazyProperties } from 'all-properties-lazy';
import {
  type AnyShape,
  type HasOptionsAndMaybePrepare,
  type InferredObject,
  type LazyOptionalOptions,
  type OptionsContext,
  prepareOptions,
  type ProvidedOptions,
} from 'bingo';

import { createFailingFunction } from './utils.ts';

export type TestOptions<OptionsShape extends AnyShape> = Promise<
  | Partial<InferredObject<OptionsShape>>
  | AwaitedLazyProperties<LazyOptionalOptions<Partial<InferredObject<OptionsShape>>>>
  | undefined
>;

export interface TestOptionsContext<OptionsShape extends AnyShape> extends Partial<
  Omit<OptionsContext<InferredObject<OptionsShape>>, 'options'>
> {
  /**
   * Any values to simulate being provided by the user, as taken in by the options' schemas.
   */
  options?: ProvidedOptions<OptionsShape>;
}

export const testOptions = async <OptionsShape extends AnyShape>(
  base: HasOptionsAndMaybePrepare<OptionsShape>,
  context: TestOptionsContext<OptionsShape> = {},
): TestOptions<OptionsShape> => {
  const options =
    context.options &&
    (await prepareOptions({ options: base.options }, { existing: context.options }));

  if (!base.prepare) {
    return options;
  }

  return await allPropertiesLazy({
    ...base.prepare({
      ...context,
      log: context.log ?? createFailingFunction('log', 'prepare()'),
      options: options ?? {},
      take: context.take ?? createFailingFunction('take', 'prepare()'),
    }),
    ...options,
  });
};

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
>;

export const testOptions = async <OptionsShape extends AnyShape>(
  base: HasOptionsAndMaybePrepare<OptionsShape>,
  context: Partial<OptionsContext<ProvidedOptions<OptionsShape>>> = {},
): TestOptions<OptionsShape> => {
  const options = await prepareOptions({ options: base.options }, { existing: context.options });

  if (!base.prepare) {
    return options;
  }

  return await allPropertiesLazy({
    ...base.prepare({
      ...context,
      log: context.log ?? createFailingFunction('log', 'prepare()'),
      options,
      take: context.take ?? createFailingFunction('take', 'prepare()'),
    }),
    ...options,
  });
};

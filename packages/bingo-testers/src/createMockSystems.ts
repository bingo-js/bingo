import type { AnyShape, InferredObject, InputWithProps, TakeInput } from 'bingo';
import type { BingoSystem } from 'bingo-systems';

import { createMockFetchers } from './createMockFetchers.ts';
import { createMockFileSystem } from './createMockFileSystem.ts';
import type { MockSystemOptions } from './types.ts';
import { createFailingFunction } from './utils.ts';

export interface MockSystems {
  system: BingoSystem;
  take: TakeInput;
}

export const createMockSystems = (settings: MockSystemOptions = {}): MockSystems => {
  const fetchers = settings.fetchers ?? createMockFetchers(fetch);
  const fs = createMockFileSystem(settings.fs);
  const runner = settings.runner ?? createFailingFunction('runner', 'an input');

  const system = { fetchers, fs, runner };

  const take =
    settings.take ??
    (((input: InputWithProps<unknown, AnyShape>, props: InferredObject<AnyShape>) =>
      input({ props, take, ...system })) as TakeInput);

  return { system, take };
};

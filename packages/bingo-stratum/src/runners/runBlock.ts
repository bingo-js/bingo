import { createSystemContextWithAuth, runCreation } from 'bingo';
import type { BingoSystem } from 'bingo-systems';

import { produceBlock } from '../producers/produceBlock.ts';
import type { BlockWithoutProps, BlockWithProps } from '../types/blocks.ts';
import type { BlockCreation } from '../types/creations.ts';

export type RunBlockSettings<
  Props extends object | undefined,
  Options extends object,
> = Props extends object
  ? RunBlockSettingsWithOptionalProps<Props, Options>
  : RunBlockSettingsWithoutProps<Options>;

export interface RunBlockSettingsWithOptionalProps<
  Props extends object,
  Options extends object,
> extends RunBlockSettingsWithoutProps<Options> {
  props?: Props;
}

export interface RunBlockSettingsWithoutProps<Options extends object> extends Partial<BingoSystem> {
  directory?: string;
  offline?: boolean;
  options: Options;
}

export interface RunBlockSettingsWithRequiredProps<
  Props extends object,
  Options extends object,
> extends RunBlockSettingsWithoutProps<Options> {
  props: Props;
}

export async function runBlock<Props extends object, Options extends object>(
  block: BlockWithProps<Props, Options>,
  settings: RunBlockSettingsWithOptionalProps<Props, Options>,
): Promise<Partial<BlockCreation<Options>>>;
export async function runBlock<Options extends object>(
  block: BlockWithoutProps<Options>,
  settings: RunBlockSettingsWithoutProps<Options>,
): Promise<Partial<BlockCreation<Options>>>;
export async function runBlock<Props extends object, Options extends object>(
  block: BlockWithoutProps<Options> | BlockWithProps<Props, Options>,
  settings: RunBlockSettings<Props, Options>,
): Promise<Partial<BlockCreation<Options>>> {
  const { directory = '.', offline } = settings;
  const system = await createSystemContextWithAuth({ directory, ...settings });

  const creation = produceBlock(
    // TODO: Why are these assertions necessary?
    // https://github.com/bingo-js/bingo/issues/283
    block as BlockWithProps<Props, Options>,
    settings as RunBlockSettingsWithRequiredProps<Props, Options>,
  );

  const result = await runCreation(creation, { offline, system });

  const suggestions = [...(creation.suggestions ?? []), ...result.newSuggestions];
  return suggestions.length ? { ...creation, suggestions } : creation;
}

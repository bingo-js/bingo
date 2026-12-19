import {
  type AnyShape,
  createSystemContextWithAuth,
  type InferredObject,
  runCreation,
  type RunTemplateSettings,
} from 'bingo';
import type { IntakeDirectory } from 'bingo-fs';

import { producePreset } from '../producers/producePreset.ts';
import type { BlockCreation } from '../types/creations.ts';
import type { Preset } from '../types/presets.ts';
import type { StratumRefinements } from '../types/refinements.ts';

export interface RunPresetSettings<OptionsShape extends AnyShape> extends RunTemplateSettings<
  OptionsShape,
  StratumRefinements<InferredObject<OptionsShape>>
> {
  /**
   * Existing file creations to be used for Blocks that can intake Props.
   */
  files?: IntakeDirectory;
}

/**
 * Generates and applies the Blocks in a Preset.
 * @template OptionsShape Schemas of options the Preset's Base takes in.
 * @see {@link https://www.create.bingo/engines/stratum/apis/runners#runTemplate}
 */
export const runPreset = async <OptionsShape extends AnyShape>(
  preset: Preset<OptionsShape>,
  settings: RunPresetSettings<OptionsShape>,
): Promise<BlockCreation<InferredObject<OptionsShape>>> => {
  const { directory = '.', offline, skips = {} } = settings;
  const system = await createSystemContextWithAuth({ directory, ...settings });

  const creation = producePreset(preset, settings);

  const result = await runCreation(creation, { offline, skips, system });

  // Add new suggestions generated as part of the creation run
  return { ...creation, suggestions: [...creation.suggestions, ...result.newSuggestions] };
};

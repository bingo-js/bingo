import type { AnyShape, InferredObject, ProduceTemplateSettings } from 'bingo';
import type { IntakeDirectory } from 'bingo-fs';

import type { BlockCreation } from '../types/creations.ts';
import type { Preset } from '../types/presets.ts';
import type { StratumRefinements } from '../types/refinements.ts';
import type { StratumTemplate } from '../types/templates.ts';
import { applyBlockRefinements } from './applyBlockRefinements.ts';
import { produceBlocks } from './produceBlocks.ts';

/**
 * Settings to run a Preset with {@link producePreset}.
 * @template OptionsShape Schemas of options defined by the Preset's Base.
 * @see {@link https://www.create.bingo/engines/stratum/apis/producers#producetemplate}
 */
export interface ProducePresetSettings<
  OptionsShape extends AnyShape,
> extends ProduceTemplateSettings<OptionsShape, StratumRefinements<InferredObject<OptionsShape>>> {
  /**
   * Existing file creations to be used for Blocks that can intake Props.
   */
  files?: IntakeDirectory;

  /**
   * Any optional Stratum customizations.
   * @see {@link https://create.bingo/engines/stratum/details/configurations#refinements}
   */
  refinements?: StratumRefinements<InferredObject<OptionsShape>>;

  /**
   * Parent Template, if more Blocks may be needed.
   */
  template?: StratumTemplate<OptionsShape>;
}

/**
 * Produces the Blocks in a Preset, merging the results into a single creation.
 * @template OptionsShape Schemas of options defined by the Preset's Base.
 * @see {@link https://www.create.bingo/engines/stratum/apis/producers#producetemplate}
 */
export const producePreset = <OptionsShape extends AnyShape>(
  preset: Preset<OptionsShape>,
  {
    files,
    mode,
    offline,
    options,
    refinements = {},
    template,
  }: ProducePresetSettings<OptionsShape>,
): BlockCreation<InferredObject<OptionsShape>> => {
  const blocks = applyBlockRefinements(
    template?.blocks ?? preset.blocks,
    preset.blocks,
    options,
    refinements.blocks,
  );

  const creation = produceBlocks(blocks, {
    blockExtensions: refinements.extensions,
    files,
    mode,
    offline,
    options,
  });

  return {
    extensions: [],
    files: {},
    requests: [],
    scripts: [],
    suggestions: [],
    ...creation,
  };
};

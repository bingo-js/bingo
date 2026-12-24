import { styleText } from 'node:util';

import type { AnyShape, InferredObject, LazyOptionalOptions, TemplatePrepareContext } from 'bingo';
import { z } from 'zod';

import {
  produceStratumTemplate,
  type ProduceStratumTemplateSettings,
} from '../producers/produceStratumTemplate.ts';
import type { Base } from '../types/bases.ts';
import type { StratumRefinements } from '../types/refinements.ts';
import type {
  StratumTemplate,
  StratumTemplateDefinition,
  StratumTemplateOptionsShapeFor,
  ZodPresetNameLiterals,
} from '../types/templates.ts';
import { createBlockRefinementOption } from '../utils/createBlockRefinementOption.ts';
import { slugifyName } from '../utils/slugifyName.ts';
import { inferExistingBlocks } from './inferExistingBlocks.ts';
import { isBlockWithName } from './utils.ts';

export const createStratumTemplate = <OptionsShape extends AnyShape>(
  base: Base<OptionsShape>,
  templateDefinition: StratumTemplateDefinition<OptionsShape>,
): StratumTemplate<OptionsShape> => {
  type Options = InferredObject<OptionsShape>;
  type TemplateOptions = InferredObject<StratumTemplateOptionsShapeFor<OptionsShape>>;

  const namedBlocks = Array.from(
    new Set(
      [
        ...(templateDefinition.blocks ?? []),
        ...templateDefinition.presets.flatMap((preset) => preset.blocks),
      ]
        .map((block) => block.about?.name)
        .filter((blockName) => typeof blockName === 'string'),
    ),
  );

  const template: StratumTemplate<OptionsShape> = {
    ...templateDefinition,
    base,
    blocks: Array.from(
      new Set([
        ...(templateDefinition.blocks ?? []),
        ...templateDefinition.presets.flatMap((preset) => preset.blocks),
      ]),
    ),
    createConfig: (config) => ({
      ...config,
      // Presets may be referred to by name, but the preset option's schema only allows slugs.
      ...(config?.options?.preset && {
        options: { ...config.options, preset: slugifyName(config.options.preset) },
      }),
      template,
    }),
    options: {
      ...base.options,
      preset: z
        .union(
          templateDefinition.presets.map((preset) =>
            z.literal(slugifyName(preset.about.name)),
          ) as ZodPresetNameLiterals,
        )
        .describe('starting set of tooling to use')
        .default(
          slugifyName((templateDefinition.suggested ?? templateDefinition.presets[0]).about.name),
        ),
      // Block refinement options are not present in the types, because:
      // * It'd be a lot of types plumbing to know the full list of Blocks.
      // * We want to discourage using them in config files: it's better to
      //   instead use imported Blocks in `refinements.blocks`.
      //
      // TODO: It would be nice to have labeled groups of options.
      // https://github.com/bingo-js/bingo/issues/288
      ...Object.fromEntries(
        namedBlocks
          .map(
            (blockName) =>
              [
                createBlockRefinementOption('add', blockName),
                z.boolean().describe(`whether to add the ${blockName} block`).optional(),
              ] as const,
          )
          .toSorted(([a], [b]) => a.localeCompare(b)),
      ),
      ...Object.fromEntries(
        namedBlocks
          .map(
            (blockName) =>
              [
                createBlockRefinementOption('exclude', blockName),
                z.boolean().describe(`whether to exclude the ${blockName} block`).optional(),
              ] as const,
          )
          .toSorted(([a], [b]) => a.localeCompare(b)),
      ),
    },
    prepare: (context): LazyOptionalOptions<Partial<TemplateOptions>> => {
      const baseContext = context as TemplatePrepareContext<
        Partial<Options>,
        StratumRefinements<Options>
      >;
      const fromBase =
        base.prepare?.(baseContext) ??
        // TODO: Why is this type assertion necessary?
        // https://github.com/bingo-js/bingo/issues/287
        ({} as LazyOptionalOptions<Partial<Options>>);

      // TODO: It would be better to run the base.prepare first to generate option defaults.
      // https://github.com/bingo-js/bingo/issues/289
      const existing = context.files && inferExistingBlocks(baseContext, template);

      if (!existing) {
        return fromBase as LazyOptionalOptions<Partial<TemplateOptions>>;
      }

      // Enable --add-* options for any inferred existing Block not matched with an explicit --exclude-*
      const blockAdds = (existing.blocks ?? [])
        .filter(isBlockWithName)
        .filter(
          (block) => !context.options[createBlockRefinementOption('exclude', block.about.name)],
        )
        .map((block) => createBlockRefinementOption('add', block.about.name));

      if (blockAdds.length) {
        context.log(
          `Detected ${blockAdds.map((add) => `--${styleText('blue', add)}`).join(' ')} from existing files on disk`,
        );
      }

      return {
        ...fromBase,
        ...Object.fromEntries(blockAdds.map((add) => [add, true])),
        preset: () => {
          if (existing.preset) {
            context.log(
              `Detected ${styleText('blue', `--preset ${existing.preset}`)} from existing files on disk`,
            );
          }

          return existing.preset;
        },
      } as LazyOptionalOptions<Partial<TemplateOptions>>;
    },
    produce: (context) =>
      produceStratumTemplate(template, context as ProduceStratumTemplateSettings<OptionsShape>),
  };

  return template;
};

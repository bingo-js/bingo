import * as prompts from '@clack/prompts';

import { checkOmittedOption } from '../../preparation/checkOmittedOption.ts';
import type { InferredOptionValues } from '../../preparation/inferOptionValues.ts';
import type { AnyShape, InferredObject } from '../../types/shapes.ts';
import { canPromptForSchema } from './canPromptForSchema.ts';

/**
 * Warns about invalid inferred values, and keeps any that won't be replaced by prompting.
 */
export const keepUnpromptedValues = async <OptionsShape extends AnyShape>(
  options: OptionsShape,
  { errors, prepared, values }: InferredOptionValues<OptionsShape>,
): Promise<Partial<InferredObject<OptionsShape>>> => {
  const kept: Record<string, unknown> = { ...values };

  for (const { message, option } of errors) {
    prompts.log.warn(message);

    const schema = options[option];
    if (!canPromptForSchema(schema) || !(await checkOmittedOption(schema)).required) {
      kept[option] = prepared[option];
    }
  }

  return kept as Partial<InferredObject<OptionsShape>>;
};

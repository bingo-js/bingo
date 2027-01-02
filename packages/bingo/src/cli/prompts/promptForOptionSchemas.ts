import * as prompts from '@clack/prompts';

import type { AnyShape, InferredObject } from '../../types/shapes.ts';
import type { SystemContext } from '../../types/system.ts';
import type { Template } from '../../types/templates.ts';
import { getSchemaDefaultValue } from '../../utils/getSchemaDefaultValue.ts';
import { getSchemaDescription } from '../../utils/getSchemaDescription.ts';
import { isOptionalSchema } from '../schemas/isOptionalSchema.ts';
import { createMissingOptionsError } from './createMissingOptionsError.ts';
import { getMissingOptionNames } from './getMissingOptionNames.ts';
import { promptForOptionSchema } from './promptForOptionSchema.ts';

export type PromptedOptions<Options extends object> =
  | PromptedOptionsCancelled<Options>
  | PromptedOptionsProduced<Options>;

export interface PromptedOptionsCancelled<Options extends object> {
  cancelled: true;
  prompted: Partial<Options>;
}

export interface PromptedOptionsProduced<Options extends object> {
  cancelled: false;
  completed: Options;
  prompted: Partial<Options>;
}

export interface PromptForOptionsSettings<OptionsShape extends AnyShape> {
  existing: Partial<InferredObject<OptionsShape>>;
  system: SystemContext;
}

export const promptForOptionSchemas = async <OptionsShape extends AnyShape, Refinements>(
  template: Template<OptionsShape, Refinements>,
  { existing, system }: PromptForOptionsSettings<OptionsShape>,
): Promise<Error | PromptedOptions<InferredObject<OptionsShape>>> => {
  type Options = InferredObject<OptionsShape>;

  const { directory } = system;
  const completed: InferredObject<AnyShape> = {
    directory,
    ...existing,
  };
  const prompted: Partial<Options> = {};

  if (!process.stdin.isTTY) {
    const missing = getMissingOptionNames(template.options, completed);
    if (missing.length) {
      return createMissingOptionsError(missing);
    }
  }

  for (const [key, schema] of Object.entries(template.options)) {
    const defaultValue = getSchemaDefaultValue(schema);
    if ((isOptionalSchema(schema) && defaultValue === undefined) || completed[key] !== undefined) {
      continue;
    }

    if (!process.stdin.isTTY) {
      completed[key] = defaultValue;
      continue;
    }

    const produced = await promptForOptionSchema(
      key,
      schema,
      getSchemaDescription(schema),
      defaultValue,
    );
    if (prompts.isCancel(produced)) {
      return { cancelled: true, prompted };
    }

    (prompted as typeof completed)[key] = produced;
  }

  return {
    cancelled: false,
    completed: {
      ...completed,
      ...prompted,
    } as Options,
    prompted,
  };
};

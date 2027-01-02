import * as prompts from '@clack/prompts';
import { withoutUndefinedProperties } from 'without-undefined-properties';

import type { AnyShape, InferredObject, ProvidedOptions } from '../../types/shapes.ts';
import type { SystemContext } from '../../types/system.ts';
import type { Template } from '../../types/templates.ts';
import { getSchemaDefaultValue } from '../../utils/getSchemaDefaultValue.ts';
import { getSchemaDescription } from '../../utils/getSchemaDescription.ts';
import { coerceValue } from '../parsers/parseZodArgs.ts';
import { createMissingOptionsError } from './createMissingOptionsError.ts';
import { getMissingOptionNames } from './getMissingOptionNames.ts';
import { promptForOptionSchema } from './promptForOptionSchema.ts';

export type PromptedOptions<Options extends object> =
  | PromptedOptionsCancelled
  | PromptedOptionsProduced<Options>;

export interface PromptedOptionsCancelled {
  cancelled: true;
  prompted: object;
}

export interface PromptedOptionsProduced<Options extends object> {
  cancelled: false;
  completed: Options;
  prompted: object;
}

export interface PromptForOptionsSettings<OptionsShape extends AnyShape> {
  existing: Partial<InferredObject<OptionsShape>>;

  /**
   * Values from before transforms, because a provided value may be transformed to undefined.
   */
  provided: ProvidedOptions<OptionsShape>;

  system: SystemContext;
}

export const promptForOptionSchemas = async <OptionsShape extends AnyShape, Refinements>(
  template: Template<OptionsShape, Refinements>,
  { existing, provided, system }: PromptForOptionsSettings<OptionsShape>,
): Promise<Error | PromptedOptions<InferredObject<OptionsShape>>> => {
  type Options = InferredObject<OptionsShape>;

  const { directory } = system;
  const completed: InferredObject<AnyShape> = {
    directory,
    ...existing,
  };
  const prompted: Record<string, unknown> = {};

  if (!process.stdin.isTTY) {
    const missing = await getMissingOptionNames(template.options, {
      ...completed,
      ...withoutUndefinedProperties({ ...provided }),
    });
    if (missing.length) {
      return createMissingOptionsError(missing);
    }
  }

  for (const [key, schema] of Object.entries(template.options)) {
    if (completed[key] !== undefined || provided[key] !== undefined) {
      continue;
    }

    const defaultValue = getSchemaDefaultValue(schema);
    if (defaultValue === undefined || !process.stdin.isTTY) {
      const omitted = await schema.safeParseAsync(undefined);
      if (omitted.success) {
        // z.coerce.string() allows undefined, but only by converting it to 'undefined'.
        if (schema._zod.optin !== undefined && omitted.data !== undefined) {
          completed[key] = omitted.data;
        }
        continue;
      }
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

    prompted[key] = produced;
    completed[key] = await schema.parseAsync(await coerceValue(schema, produced));
  }

  return {
    cancelled: false,
    completed: completed as Options,
    prompted,
  };
};

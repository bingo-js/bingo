import * as prompts from '@clack/prompts';

import type { AnyShape, InferredObject } from '../../types/shapes.ts';
import type { SystemContext } from '../../types/system.ts';
import type { Template } from '../../types/templates.ts';
import { getSchemaDefaultValue } from '../../utils/getSchemaDefaultValue.ts';
import { getSchemaDescription } from '../../utils/getSchemaDescription.ts';
import { tryCatchSafe } from '../../utils/tryCatch.ts';
import { promptForOptionSchema } from './promptForOptionSchema.ts';
import { getComplaint } from './validators.ts';

export type PromptedOptions<Options extends object> =
  | PromptedOptionsCancelled
  | PromptedOptionsProduced<Options>;

export interface PromptedOptionsCancelled {
  cancelled: true;
  prompted: PromptedValues;
}

export interface PromptedOptionsProduced<Options extends object> {
  cancelled: false;
  completed: Options;
  prompted: PromptedValues;
}

/**
 * Prompted values before any transforms, so that they can be suggested as CLI flags.
 */
export type PromptedValues = Record<string, unknown>;

export interface PromptForOptionsSettings<OptionsShape extends AnyShape> {
  existing: Partial<InferredObject<OptionsShape>>;

  /**
   * Options provided by the user, which are never prompted for, even if transformed to undefined.
   */
  provided?: object;
  system: SystemContext;
}

export const promptForOptionSchemas = async <OptionsShape extends AnyShape, Refinements>(
  template: Template<OptionsShape, Refinements>,
  { existing, provided = {}, system }: PromptForOptionsSettings<OptionsShape>,
): Promise<PromptedOptions<InferredObject<OptionsShape>>> => {
  type Options = InferredObject<OptionsShape>;

  const { directory } = system;
  const completed: InferredObject<AnyShape> = {
    directory,
    ...existing,
  };
  const prompted: PromptedValues = {};

  for (const [key, schema] of Object.entries(template.options)) {
    if (completed[key] !== undefined || key in provided) {
      continue;
    }

    const defaultValue = getSchemaDefaultValue(schema);
    if (defaultValue === undefined) {
      const omitted = await tryCatchSafe(schema.safeParseAsync(undefined));

      if (omitted?.success) {
        // Schemas such as z.coerce.string() allow undefined, but only by converting it to 'undefined'.
        if (schema._zod.optin !== undefined && omitted.data !== undefined) {
          completed[key] = omitted.data;
        }
        continue;
      }
    }

    let complaint: string | undefined;
    let produced: unknown;

    // Only text prompts validate their value while prompting.
    do {
      produced = await promptForOptionSchema(
        key,
        schema,
        getSchemaDescription(schema),
        defaultValue,
      );
      if (prompts.isCancel(produced)) {
        return { cancelled: true, prompted };
      }

      complaint = await getComplaint(schema, produced);
      if (complaint) {
        prompts.log.warn(complaint);
      }
    } while (complaint);

    prompted[key] = produced;
    completed[key] = await schema.parseAsync(produced);
  }

  return {
    cancelled: false,
    completed: completed as Options,
    prompted,
  };
};

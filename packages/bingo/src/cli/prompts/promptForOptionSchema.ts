import * as prompts from '@clack/prompts';
import * as z from 'zod';

import { getSchemaDescription } from '../../utils/getSchemaDescription.ts';
import { getSchemaInner } from '../../utils/getSchemaInner.ts';
import { coerceValue } from '../parsers/parseZodArgs.ts';
import { isZodDefaultDef } from '../schemas/isZodDefaultDef.ts';
import { type PromptFriendlyZodDef } from '../schemas/types.ts';
import { validateNumber, validatorFromSchema } from './validators.ts';

/**
 * @returns The provided value before any transforms, or a Clack cancellation symbol.
 */
export const promptForOptionSchema = async (
  key: string,
  schema: z.ZodType,
  description: string | undefined,
  defaultValue: unknown,
): Promise<unknown> => {
  if (isZodDefaultDef(schema.def)) {
    const innerType = schema.def.innerType as z.ZodType;

    return await promptForOptionSchema(
      key,
      innerType,
      getSchemaDescription(innerType),
      defaultValue,
    );
  }

  const def = getSchemaInner(schema).def as unknown as PromptFriendlyZodDef;
  const message = description
    ? `What will the ${description} be? (--${key})`
    : `What will the --${key} be?`;
  const placeholder = typeof defaultValue === 'string' ? defaultValue : undefined;
  let value: unknown;

  while (value === undefined || value === '') {
    switch (def.type) {
      case 'boolean': {
        value = await prompts.confirm({
          initialValue: typeof defaultValue === 'boolean' ? defaultValue : undefined,
          message,
        });
        break;
      }

      case 'enum': {
        const options = z.core.util.getEnumValues(def.entries).map((value) => ({ value })) as {
          value: string;
        }[];

        return await prompts.select({
          initialValue: defaultValue as string,
          message,
          options,
        });
      }

      case 'number':
        value = Number(
          await prompts.text({
            message,
            placeholder,
            validate: async (text) =>
              validateNumber(text) ?? (await validatorFromSchema(schema, Number)(text)),
          }),
        );
        break;

      case 'union':
        if (isLiteralUnion(def.options)) {
          const text = await prompts.select({
            initialValue: defaultValue as string,
            message,
            options: def.options.flatMap((option) =>
              // TODO: Handle non-string-like schema data types
              // https://github.com/bingo-js/bingo/issues/285
              option.def.values.map((value) => ({
                value: String(value),
              })),
            ),
          });

          return await cancelOrCoerce(schema, text);
        }
      // falls through

      default: {
        const text = await prompts.text({
          message,
          placeholder,
          validate: validatorFromSchema(
            schema,
            async (provided) => await coerceValue(schema, provided),
          ),
        });

        return await cancelOrCoerce(schema, text);
      }
    }
  }

  return value;
};

const cancelOrCoerce = async (schema: z.ZodType, text: unknown) =>
  prompts.isCancel(text) ? text : await coerceValue(schema, text);

const isLiteralUnion = (options: readonly z.core.SomeType[]): options is readonly z.ZodLiteral[] =>
  options.every((option) => (option as z.ZodType).def.type === 'literal');

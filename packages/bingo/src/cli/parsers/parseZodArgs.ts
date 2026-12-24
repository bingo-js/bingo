// TODO: Split out into standalone package
// https://github.com/bingo-js/bingo/issues/285
import {
  parseArgs,
  type ParseArgsOptionDescriptor,
  type ParseArgsOptionsConfig,
  type ParseArgsOptionsType,
} from 'node:util';

import type { z } from 'zod';

import { toError } from '../../errors/toError.ts';
import type { OptionError } from '../../preparation/optionErrors.ts';
import type { AnyShape, InferredObject } from '../../types/shapes.ts';

export interface CollectedZodArgs<OptionsShape extends AnyShape> {
  errors: OptionError[];

  /**
   * Errors for flags whose schemas can't be parsed from the CLI.
   */
  unsupported: OptionError[];

  /**
   * Values of all flags. Any that have errors are left as they were in the args.
   */
  values: Partial<InferredObject<OptionsShape>>;
}

export const parseZodArgs = async <OptionsShape extends AnyShape>(
  args: string[],
  options: OptionsShape,
): Promise<Error | InferredObject<OptionsShape>> => {
  const { errors, values } = await collectZodArgs(args, options);

  return errors.length ? new Error(errors[0].message) : (values as InferredObject<OptionsShape>);
};

export const collectZodArgs = async <OptionsShape extends AnyShape>(
  args: string[],
  options: OptionsShape,
): Promise<CollectedZodArgs<OptionsShape>> => {
  const argsOptions: ParseArgsOptionsConfig = {};
  const unsupportedMessages = new Map<string, string>();

  for (const [key, value] of Object.entries(options)) {
    const argsOption = zodValueToArgsOption(key, value);

    if (argsOption instanceof Error) {
      unsupportedMessages.set(key, argsOption.message);
    } else {
      argsOptions[key] = argsOption;
    }
  }

  const { values } = parseArgs({
    args,
    options: argsOptions,
    strict: false,
  });
  const errors: OptionError[] = [];
  const parsed: Record<string, unknown> = { ...values };

  for (const key of Object.keys(argsOptions)) {
    if (values[key] === undefined) {
      continue;
    }

    try {
      const value = await coerceValue(options[key], values[key]);
      const { error } = await options[key].safeParseAsync(value);

      if (error) {
        errors.push({ message: describeInvalidValue(key, values[key], error), option: key });
      } else {
        parsed[key] = value;
      }
    } catch (error) {
      errors.push({
        message: `Invalid value for --${key} (${JSON.stringify(values[key])}): ${toError(error).message}`,
        option: key,
      });
    }
  }

  return {
    errors,
    unsupported: Array.from(unsupportedMessages)
      .filter(([option]) => values[option] !== undefined)
      .map(([option, message]) => ({ message, option })),
    values: parsed as Partial<InferredObject<OptionsShape>>,
  };
};

const describeInvalidValue = (key: string, value: unknown, error: z.ZodError) =>
  value === true || (Array.isArray(value) && value.includes(true))
    ? `--${key} needs a value.`
    : `Invalid value for --${key} (${JSON.stringify(value)}): ${error.issues
        .map((issue) => issue.message)
        .join('; ')}`;

const coerceValue = async (schema: z.ZodType, value: unknown): Promise<unknown> => {
  const def = schema.def;

  switch (def.type) {
    case 'array':
      return Array.isArray(value)
        ? await Promise.all(
            value.map(async (element) =>
              coerceValue((def as z.core.$ZodArrayDef).element as z.ZodType, element),
            ),
          )
        : value;

    case 'boolean':
      return value === 'true' ? true : value === 'false' ? false : value;

    case 'default':
    case 'nullable':
    case 'optional':
    case 'readonly':
      return coerceValue((def as z.core.$ZodOptionalDef).innerType as z.ZodType, value);

    case 'literal': {
      const { values } = def as z.core.$ZodLiteralDef<z.core.util.Literal>;
      const index = values.findIndex((literal) => String(literal) === value);

      return index === -1 ? value : values[index];
    }

    case 'number':
      return typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))
        ? Number(value)
        : value;

    case 'pipe':
      return coerceValue((def as z.core.$ZodPipeDef).in as z.ZodType, value);

    case 'union':
      for (const option of (def as z.core.$ZodUnionDef).options as z.ZodType[]) {
        const coerced = await coerceValue(option, value);

        if ((await option.safeParseAsync(coerced)).success) {
          return coerced;
        }
      }
  }

  return value;
};

const zodValueToArgsOption = (
  key: string,
  zodValue: z.ZodType,
): Error | ParseArgsOptionDescriptor => {
  const def = zodValue.def;

  switch (def.type) {
    case 'array': {
      const inner = zodValueToArgsOption(key, (def as z.core.$ZodArrayDef).element as z.ZodType);
      if (inner instanceof Error) {
        return inner;
      }
      return {
        ...inner,
        multiple: true,
      };
    }

    case 'boolean':
    case 'enum':
    case 'literal':
    case 'number':
    case 'string':
      return {
        type: zodValueTypeToArgsOptionType(def),
      };

    case 'default':
    case 'nullable':
    case 'optional':
    case 'readonly':
      return zodValueToArgsOption(key, (def as z.core.$ZodOptionalDef).innerType as z.ZodType);

    case 'pipe':
      return zodValueToArgsOption(key, (def as z.core.$ZodPipeDef).in as z.ZodType);

    case 'union':
      return zodValueToArgsOption(key, (def as z.core.$ZodUnionDef).options[0] as z.ZodType);
  }

  return new Error(`create does not know how to parse --${key}'s Zod type on the CLI: ${def.type}`);
};

const zodValueTypeToArgsOptionType = (def: z.core.$ZodTypeDef): ParseArgsOptionsType =>
  def.type === 'boolean' ||
  (def.type === 'literal' &&
    typeof (def as z.core.$ZodLiteralDef<z.core.util.Literal>).values[0] === 'boolean')
    ? 'boolean'
    : 'string';

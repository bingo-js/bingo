// TODO: Split out into standalone package
// https://github.com/bingo-js/bingo/issues/285
import {
  parseArgs,
  type ParseArgsOptionDescriptor,
  type ParseArgsOptionsConfig,
  type ParseArgsOptionsType,
} from 'node:util';

import type { z } from 'zod';

import type { AnyShape, ProvidedOptions } from '../../types/shapes.ts';

/**
 * @returns Flag values validated by their schemas, but without running any transforms on them.
 */
export const parseZodArgs = async <OptionsShape extends AnyShape>(
  args: string[],
  options: OptionsShape,
): Promise<Error | ProvidedOptions<OptionsShape>> => {
  const argsOptions: ParseArgsOptionsConfig = {};

  for (const [key, value] of Object.entries(options)) {
    const argsOption = zodValueToArgsOption(key, value);

    if (!(argsOption instanceof Error)) {
      argsOptions[key] = argsOption;
    }
  }

  const { values } = parseArgs({
    args,
    options: argsOptions,
    strict: false,
  });
  const parsed: Record<string, unknown> = { ...values };

  for (const key of Object.keys(argsOptions)) {
    if (values[key] === undefined) {
      continue;
    }

    const value = await coerceValue(options[key], values[key]);
    let result;
    try {
      result = await options[key].safeParseAsync(value);
    } catch (error) {
      return error instanceof Error ? error : new Error(String(error));
    }

    if (!result.success) {
      return new Error(describeInvalidValue(key, values[key], result.error));
    }

    parsed[key] = value;
  }

  return parsed as ProvidedOptions<OptionsShape>;
};

const describeInvalidValue = (key: string, value: unknown, error: z.ZodError) =>
  value === true || (Array.isArray(value) && value.includes(true))
    ? `--${key} needs a value.`
    : `Invalid value for --${key} (${JSON.stringify(value)}): ${error.issues
        .map((issue) => issue.message)
        .join('; ')}`;

/**
 * Converts a string from the CLI to the literal, boolean, or number its schema takes in, if any.
 */
export const coerceValue = async (schema: z.ZodType, value: unknown): Promise<unknown> => {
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
    case 'prefault':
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
    case 'prefault':
    case 'readonly':
      return zodValueToArgsOption(key, (def as z.core.$ZodOptionalDef).innerType as z.ZodType);

    case 'pipe':
      return zodPipeToArgsOption(key, def as z.core.$ZodPipeDef);

    case 'union': {
      const argsOption = (def as z.core.$ZodUnionDef).options
        .map((option) => zodValueToArgsOption(key, option as z.ZodType))
        .find((option) => !(option instanceof Error));

      if (argsOption) {
        return argsOption;
      }
    }
  }

  return new Error(`create does not know how to parse --${key}'s Zod type on the CLI: ${def.type}`);
};

const zodPipeToArgsOption = (
  key: string,
  def: z.core.$ZodPipeDef,
): Error | ParseArgsOptionDescriptor => {
  if ((def.in as z.ZodType).def.type !== 'transform') {
    return zodValueToArgsOption(key, def.in as z.ZodType);
  }

  // z.preprocess() takes in unknown values, so they're strings unless it's for a boolean.
  const output = zodValueToArgsOption(key, def.out as z.ZodType);

  return !(output instanceof Error) && output.type === 'boolean' ? output : { type: 'string' };
};

const zodValueTypeToArgsOptionType = (def: z.core.$ZodTypeDef): ParseArgsOptionsType =>
  def.type === 'boolean' ||
  (def.type === 'literal' &&
    typeof (def as z.core.$ZodLiteralDef<z.core.util.Literal>).values[0] === 'boolean')
    ? 'boolean'
    : 'string';

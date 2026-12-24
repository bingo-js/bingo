import type { z } from 'zod';

import type { AnyShape } from '../types/shapes.ts';

/**
 * Describes why an option, or something needed to resolve options, can't be used.
 * @see {@link https://create.bingo/build/apis/resolve-options}
 */
export interface OptionError {
  /**
   * Full description of the problem.
   */
  message: string;

  /**
   * Name of the option, if the problem is specific to one.
   */
  option?: string;
}

/**
 * Finds values that a template's schemas don't allow, for values that didn't come from flags.
 * @param options Schemas of options the template takes in.
 * @param values Values typed as the schemas' outputs, such as those from a config file.
 * @param source Where the values came from, such as 'config file'.
 * @param overrides Already validated values that are used instead of any of the same name.
 */
export const getInvalidOptions = async (
  options: AnyShape,
  values: object,
  source: string,
  overrides: object,
): Promise<OptionError[]> => {
  const errors: OptionError[] = [];

  for (const [option, value] of Object.entries(values)) {
    if (
      value === undefined ||
      Object.hasOwn(overrides, option) ||
      !Object.hasOwn(options, option) ||
      // These values are already what the schema would output, so they can't be parsed again.
      containsPipe(options[option])
    ) {
      continue;
    }

    const { error } = await options[option].safeParseAsync(value);
    if (error) {
      errors.push({
        message: `Invalid ${source} value for --${option}: ${error.issues.map(describeIssue).join('; ')}`,
        option,
      });
    }
  }

  return errors;
};

export const joinOptionErrors = (errors: OptionError[]): Error =>
  new Error(errors.map((error) => error.message).join('\n'));

const describeIssue = ({ message, path }: z.core.$ZodIssue) =>
  path.length ? `${path.map(String).join('.')}: ${message}` : message;

/**
 * Whether a schema or any schema inside of it might output a value that it wouldn't take as input.
 */
const containsPipe = (schema: z.core.$ZodType, seen = new Set<z.core.$ZodType>()): boolean => {
  if (seen.has(schema)) {
    return false;
  }

  seen.add(schema);

  const def = schema._zod.def as InnerSchemas;

  return (
    def.type === 'pipe' ||
    def.type === 'transform' ||
    [
      def.catchall,
      def.element,
      def.getter?.(),
      def.innerType,
      def.keyType,
      def.left,
      def.rest,
      def.right,
      def.valueType,
      ...(def.items ?? []),
      ...(def.options ?? []),
      ...Object.values(def.shape ?? {}),
    ].some((inner) => inner && containsPipe(inner, seen))
  );
};

/**
 * All the places that the different kinds of Zod schemas keep the schemas inside of them.
 */
interface InnerSchemas extends z.core.$ZodTypeDef {
  catchall?: z.core.$ZodType;
  element?: z.core.$ZodType;
  getter?: () => z.core.$ZodType;
  innerType?: z.core.$ZodType;
  items?: z.core.$ZodType[];
  keyType?: z.core.$ZodType;
  left?: z.core.$ZodType;
  options?: z.core.$ZodType[];
  rest?: null | z.core.$ZodType;
  right?: z.core.$ZodType;
  shape?: Record<string, z.core.$ZodType>;
  valueType?: z.core.$ZodType;
}

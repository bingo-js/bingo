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
      !Object.hasOwn(options, option)
    ) {
      continue;
    }

    const issues = await getOutputIssues(options[option], value);
    if (issues.length) {
      errors.push({
        message: `Invalid ${source} value for --${option}: ${issues.join('; ')}`,
        option,
      });
    }
  }

  return errors;
};

export const joinOptionErrors = (errors: OptionError[]): Error =>
  new Error(errors.map((error) => error.message).join('\n'));

// These values are already what the schema would output, so parsing them could transform them twice.
// Encoding goes from output to input instead. It throws if it gets to a transform, which can't be
// reversed: at that point, everything about the value that can be checked has been.
const getOutputIssues = async (schema: AnyShape[string], value: unknown): Promise<string[]> => {
  try {
    const { error } = await schema.safeEncodeAsync(value);

    return (error?.issues ?? []).map(({ message, path }) =>
      path.length ? `${path.map(String).join('.')}: ${message}` : message,
    );
  } catch (error) {
    if (error instanceof Error && error.name === 'ZodEncodeError') {
      return [];
    }

    throw error;
  }
};

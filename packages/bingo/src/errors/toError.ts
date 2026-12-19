import { describeNonError } from './describeNonError.ts';
import { isError } from './isError.ts';

/**
 * Converts any thrown value to one that satisfies instanceof Error.
 */
export const toError = (value: unknown): Error => {
  if (value instanceof Error) {
    return value;
  }

  if (isError(value)) {
    return new Error(value.message, { cause: value });
  }

  const error = new Error(`Non-error thrown: ${describeNonError(value)}`);

  // The stack would be for this function, rather than where the value was thrown.
  delete error.stack;

  return error;
};

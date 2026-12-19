import { describeNonError } from './describeNonError.ts';
import { isError } from './isError.ts';

/**
 * Converts any thrown value to one that satisfies instanceof Error.
 */
export const toError = (value: unknown): Error => {
  if (value instanceof Error) {
    return value;
  }

  return isError(value)
    ? new Error(value.message, { cause: value })
    : new Error(`Non-error thrown: ${describeNonError(value)}`);
};

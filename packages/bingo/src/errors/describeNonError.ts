/**
 * Describes a thrown value or cause that isn't an Error.
 * Objects aren't printed in full because they may contain secrets, such as request headers.
 */
export const describeNonError = (value: unknown): string => {
  if (typeof value !== 'object' || value === null) {
    return String(value);
  }

  return 'message' in value && typeof value.message === 'string'
    ? value.message
    : `(${Array.isArray(value) ? 'array' : 'object'} without a message)`;
};

/**
 * Describes a thrown value or cause that isn't an Error.
 * Objects aren't printed in full because they may contain secrets, such as request headers.
 */
export const describeNonError = (value: unknown): string => {
  try {
    if (typeof value !== 'object' || value === null) {
      return String(value);
    }

    return 'message' in value && typeof value.message === 'string' && value.message
      ? value.message
      : `(${Array.isArray(value) ? 'array' : 'object'} without a message)`;
  } catch {
    // Describing a failure should never cause another one, such as from a throwing getter.
    return '(error that could not be displayed)';
  }
};

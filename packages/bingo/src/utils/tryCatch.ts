import { toError } from '../errors/toError.ts';

/**
 * Callers check results with instanceof Error, so anything else that's thrown must be converted.
 * Otherwise a thrown string, or an Error from another realm, would be mistaken for a success.
 */
export const tryCatchError = async <T>(promise: Promise<T>): Promise<Error | T> => {
  try {
    return await promise;
  } catch (error) {
    return toError(error);
  }
};

export const tryCatchSafe = async <T>(promise: Promise<T>): Promise<T | undefined> => {
  try {
    return await promise;
  } catch {
    return undefined;
  }
};

export const tryCatchSafeSync = <T>(computer: () => T): T | undefined => {
  try {
    return computer();
  } catch {
    return undefined;
  }
};

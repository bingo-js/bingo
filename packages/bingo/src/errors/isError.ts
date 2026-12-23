import { types } from 'node:util';

/**
 * Whether a value is an Error, including those from other realms such as node:vm contexts.
 */
export const isError = (value: unknown): value is Error =>
  // Error.isError() isn't available until Node.js 24.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  value instanceof Error || types.isNativeError(value);

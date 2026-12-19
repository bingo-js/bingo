import vm from 'node:vm';

import { describe, expect, it } from 'vitest';

import { tryCatchError } from './tryCatch.ts';

describe(tryCatchError, () => {
  it('returns the value when the promise resolves', async () => {
    expect(await tryCatchError(Promise.resolve('abc'))).toBe('abc');
  });

  it('returns the same error when the promise rejects with an Error', async () => {
    const error = new Error('Oh no!');

    expect(await tryCatchError(Promise.reject(error))).toBe(error);
  });

  it.each([
    ['a string', 'Oh no!'],
    ['undefined', undefined],
    ['an Error from another realm', vm.runInNewContext('new Error("Oh no!")') as unknown],
  ])('returns an Error when the promise rejects with %s', async (_, value) => {
    // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
    expect(await tryCatchError(Promise.reject(value))).toBeInstanceOf(Error);
  });
});

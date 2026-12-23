import vm from 'node:vm';

import { describe, expect, it } from 'vitest';

import { toError } from './toError.ts';

describe(toError, () => {
  it('returns the same value when it is an Error', () => {
    const error = new Error('Oh no!');

    expect(toError(error)).toBe(error);
  });

  it('wraps the value when it is an Error from another realm', () => {
    const error: unknown = vm.runInNewContext('new Error("Oh no!")');

    expect(error).not.toBeInstanceOf(Error);
    expect(toError(error)).toEqual(new Error('Oh no!', { cause: error }));
  });

  it.each([
    ['Oh no!', 'Oh no!'],
    [undefined, 'undefined'],
    [null, 'null'],
    [{ message: 'Oh no!' }, 'Oh no!'],
    [{ token: 'abc' }, '(object without a message)'],
    [{ message: '' }, '(object without a message)'],
    [['abc'], '(array without a message)'],
  ])('creates an Error when given %o', (value, expected) => {
    const actual = toError(value);

    expect(actual).toEqual(new Error(`Non-error thrown: ${expected}`));
    expect(actual.stack).toBeUndefined();
  });

  it('creates an Error when reading the value throws', () => {
    const value = {
      get message() {
        throw new Error('Unexpected.');
      },
    };

    expect(toError(value).message).toBe('Non-error thrown: (error that could not be displayed)');
  });
});

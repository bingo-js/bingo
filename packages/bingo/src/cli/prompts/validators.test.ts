import { describe, expect, it, test, vi } from 'vitest';
import { z } from 'zod';

import { validateNewDirectory, validateNumber, validatorFromSchema } from './validators.ts';

const mockExistsSync = vi.fn();

vi.mock('node:fs', () => ({
  get existsSync() {
    return mockExistsSync;
  },
}));

describe('validators', () => {
  describe(validateNewDirectory, () => {
    it('returns undefined when the directory does not exist', () => {
      mockExistsSync.mockReturnValueOnce(true);

      const actual = validateNewDirectory('dir');

      expect(actual).toBe('That directory already exists. Please choose another one.');
    });

    it('returns a complaint when the directory exists', () => {
      mockExistsSync.mockReturnValueOnce(true);

      const actual = validateNewDirectory('dir');

      expect(actual).toBe('That directory already exists. Please choose another one.');
    });

    it('returns a complaint when the directory name is empty', () => {
      const actual = validateNewDirectory('');

      expect(actual).toBe('Please enter a value.');
      expect(mockExistsSync).not.toHaveBeenCalled();
    });
  });

  describe(validateNumber, () => {
    test.each([
      ['', undefined],
      ['a', 'Please enter a numeric value.'],
      ['a1', 'Please enter a numeric value.'],
      ['0', undefined],
      ['1', undefined],
    ])('%j', (input, expected) => {
      expect(validateNumber(input)).toEqual(expected);
    });
  });

  describe(validatorFromSchema, () => {
    const schema = z.string().refine((value) => value !== 'a', {
      error: "Value cannot be 'a'",
    });

    const validator = validatorFromSchema(schema);

    test.each([
      ['a', "Value cannot be 'a'"],
      ['', 'Please enter a value.'],
      ['b', undefined],
    ])('%j', async (input, expected) => {
      expect(await validator(input)).toEqual(expected);
    });

    it('validates the coerced value when given a coercer', async () => {
      const validate = validatorFromSchema(z.number().max(5), Number);

      expect(await validate('5')).toBeUndefined();
      expect(await validate('6')).toMatch(/Too big/);
    });

    it("returns a transform's error message when it throws", async () => {
      const validate = validatorFromSchema(
        z.string().transform(() => {
          throw new Error('Oh no!');
        }),
      );

      expect(await validate('abc')).toBe('Oh no!');
    });

    it('validates when the schema has an async transform', async () => {
      const validate = validatorFromSchema(z.email().transform((value) => Promise.resolve(value)));

      expect(await validate('a@b.cd')).toBeUndefined();
      expect(await validate('abc')).toBe('Invalid email address');
    });
  });
});

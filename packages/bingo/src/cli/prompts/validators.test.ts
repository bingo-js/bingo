import { describe, expect, it, test, vi } from 'vitest';
import { z } from 'zod';

import { validateNewDirectory, validatorFromSchema } from './validators.ts';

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

    it('validates the coerced value when the schema is a number', async () => {
      const validate = validatorFromSchema(z.number().max(5));

      expect(await validate('5')).toBeUndefined();
      expect(await validate('6')).toMatch(/Too big/);
      expect(await validate('a')).toMatch(/expected number/);
      expect(await validate(undefined)).toBe('Please enter a value.');
    });
  });
});

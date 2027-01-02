import { describe, expect, it, test, vi } from 'vitest';
import { z } from 'zod';

import { validateNewDirectory, validatorFromSchema } from './validators.ts';

const mockExistsSync = vi.fn();
const mockReaddirSync = vi.fn();

vi.mock('node:fs', () => ({
  get existsSync() {
    return mockExistsSync;
  },
  get readdirSync() {
    return mockReaddirSync;
  },
}));

describe('validators', () => {
  describe(validateNewDirectory, () => {
    it('returns undefined when the directory does not exist', () => {
      mockExistsSync.mockReturnValueOnce(false);

      const actual = validateNewDirectory('dir');

      expect(actual).toBeUndefined();
    });

    it('returns undefined when the directory exists and is empty', () => {
      mockExistsSync.mockReturnValueOnce(true);
      mockReaddirSync.mockReturnValueOnce([]);

      const actual = validateNewDirectory('dir');

      expect(actual).toBeUndefined();
    });

    it.each([['.git'], ['package.json']])(
      'returns a complaint when the directory only contains %s',
      (child) => {
        mockExistsSync.mockReturnValueOnce(true);
        mockReaddirSync.mockReturnValueOnce([child]);

        const actual = validateNewDirectory('dir');

        expect(actual).toBe('That directory already has content in it. Please choose another one.');
      },
    );

    it('returns a complaint when the path exists but cannot be read as a directory', () => {
      mockExistsSync.mockReturnValueOnce(true);
      mockReaddirSync.mockImplementationOnce(() => {
        throw new Error('ENOTDIR: not a directory');
      });

      const actual = validateNewDirectory('dir');

      expect(actual).toBe("That path can't be read as a directory. Please choose another one.");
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

import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { keepUnpromptedValues } from './keepUnpromptedValues.ts';

const mockWarn = vi.fn();

vi.mock('@clack/prompts', () => ({
  log: {
    get warn() {
      return mockWarn;
    },
  },
}));

describe(keepUnpromptedValues, () => {
  it('warns about every invalid value and only drops those that will be prompted for', async () => {
    const options = {
      coerced: z.coerce.string().min(5),
      defaulted: z.string().default('abc'),
      object: z.object({ minimum: z.string() }),
      optional: z.string().optional(),
      required: z.string(),
      valid: z.string(),
    };
    const invalid = 123 as unknown as string;
    const errors = ['coerced', 'defaulted', 'object', 'optional', 'required'].map((option) => ({
      message: `Invalid: ${option}`,
      option,
    }));

    const actual = await keepUnpromptedValues(options, {
      errors,
      prepared: {
        coerced: invalid,
        defaulted: invalid,
        object: { minimum: invalid },
        optional: invalid,
        required: invalid,
        valid: 'abc',
      },
      values: { valid: 'abc' },
    });

    expect(actual).toEqual({
      defaulted: invalid,
      object: { minimum: invalid },
      optional: invalid,
      valid: 'abc',
    });
    expect(mockWarn.mock.calls).toEqual(errors.map(({ message }) => [message]));
  });
});

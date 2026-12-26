import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { validateOptions } from './optionErrors.ts';

const act = async (schema: z.ZodType, value: unknown) =>
  await validateOptions({ value: schema }, { value }, 'inferred', {});

const asyncSchema = z.string().refine(async (value) => {
  await Promise.resolve();
  return value === 'a';
});

describe(validateOptions, () => {
  it('does not check undefined, overridden, and unknown values', async () => {
    const values = { overridden: 1, undefined, unknown: 1 };

    const actual = await validateOptions(
      { overridden: z.string(), undefined: z.string() },
      values,
      'inferred',
      { overridden: 'abc' },
    );

    expect(actual).toEqual({ errors: [], values });
  });

  it('includes the path in errors for nested values', async () => {
    const schema = z.object({ inner: z.array(z.string()) });

    expect(await act(schema, { inner: ['a', 1] })).toEqual({
      errors: [
        {
          message:
            'Invalid inferred value for --value: inner[1]: Invalid input: expected string, received number',
          option: 'value',
        },
      ],
      values: {},
    });
  });

  it.each([
    ['default', z.enum(['a', 'b']).default('a'), 'b', 'c'],
    ['async refinement', asyncSchema, 'a', 'b'],
    ['nullable', z.string().nullable().optional(), null, 3],
    ['coercion', z.coerce.number().min(2), 3, 1],
    ['codec', z.codec(z.string(), z.boolean(), { decode: Boolean, encode: String }), true, 'true'],
  ])('checks values against the output of a schema: %s', async (_, schema, valid, invalid) => {
    expect(await act(schema, valid)).toEqual({ errors: [], values: { value: valid } });
    expect(await act(schema, invalid)).toEqual({ errors: [expect.anything()], values: {} });
  });

  it('allows any value for a transform, as its output is not known', async () => {
    const schema = z.array(z.string().transform(Number));

    expect(await act(schema, [3])).toEqual({ errors: [], values: { value: [3] } });
  });
});

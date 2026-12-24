import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { getInvalidOptions } from './optionErrors.ts';

const act = async (schema: z.ZodType, value: unknown) =>
  (await getInvalidOptions({ value: schema }, { value }, 'inferred', {})).map(
    ({ message }) => message,
  );

const asyncSchema = z.string().refine(async (value) => {
  await Promise.resolve();
  return value === 'a';
});

describe(getInvalidOptions, () => {
  it('returns no errors for undefined, overridden, and unknown values', async () => {
    const actual = await getInvalidOptions(
      { overridden: z.string(), undefined: z.string() },
      { overridden: 1, undefined, unknown: 1 },
      'inferred',
      { overridden: 'abc' },
    );

    expect(actual).toEqual([]);
  });

  it('includes the path in errors for nested values', async () => {
    const schema = z.object({ inner: z.array(z.string()) });

    expect(await act(schema, { inner: ['a', 1] })).toEqual([
      'Invalid inferred value for --value: inner.1: Invalid input: expected string, received number',
    ]);
  });

  it.each([
    ['default', z.enum(['a', 'b']).default('a'), 'b'],
    ['async refinement', asyncSchema, 'a'],
    ['transform', z.string().transform(Number), 3],
    ['transform in a union', z.union([z.string().transform(Number), z.boolean()]), 3],
    ['transform with a valid output', z.string().transform(Number).pipe(z.number().min(2)), 3],
    ['preprocess', z.preprocess(String, z.string().transform(Number)), 3],
    ['pipe to a coercion', z.string().pipe(z.coerce.number()), 3],
    ['wrapped pipe', z.string().pipe(z.coerce.date()).nullable().optional(), new Date()],
    ['wrapped pipe that is null', z.string().pipe(z.coerce.date()).nullable().optional(), null],
  ])('allows a valid output of a schema with a(n) %s', async (_, schema, value) => {
    expect(await act(schema, value)).toEqual([]);
  });

  it.each([
    ['default', z.enum(['a', 'b']).default('a'), 'c'],
    ['async refinement', asyncSchema, 'b'],
    ['transform with an invalid output', z.string().transform(Number).pipe(z.number().min(2)), 1],
    ['preprocess', z.preprocess(String, z.string()), 3],
    ['nullable', z.string().nullable().optional(), 3],
  ])('reports an invalid output of a schema with a(n) %s', async (_, schema, value) => {
    expect(await act(schema, value)).toHaveLength(1);
  });

  it('throws an error thrown by a schema', async () => {
    const schema = z.string().refine(() => {
      throw new Error('Oh no!');
    });

    await expect(act(schema, 'a')).rejects.toThrow('Oh no!');
  });
});

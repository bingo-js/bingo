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

const recursiveSchema = z.object({
  get child() {
    return recursiveSchema.optional();
  },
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
    ['nullable', z.string().nullable().optional(), null],
    ['coercion', z.coerce.number().min(2), 3],
    ['recursive', recursiveSchema, { child: { child: {} } }],
  ])('allows an allowed value of a schema: %s', async (_, schema, value) => {
    expect(await act(schema, value)).toEqual([]);
  });

  it.each([
    ['default', z.enum(['a', 'b']).default('a'), 'c'],
    ['async refinement', asyncSchema, 'b'],
    ['nullable', z.string().nullable().optional(), 3],
    ['coercion', z.coerce.number().min(2), 1],
    ['recursive', recursiveSchema, { child: { child: 3 } }],
  ])('reports a value that is not allowed by a schema: %s', async (_, schema, value) => {
    expect(await act(schema, value)).toHaveLength(1);
  });

  const pipe = z.string().pipe(z.coerce.number());

  it.each([
    ['transform', z.string().transform(Number), 3],
    ['preprocess', z.preprocess(String, z.string().transform(Number)), 3],
    ['pipe', pipe, 3],
    [
      'codec',
      z.codec(z.string(), z.boolean(), { decode: (value) => value === 'true', encode: String }),
      true,
    ],
    ['wrapped', pipe.default(1).nullable().optional().readonly(), 3],
    ['array', z.array(pipe), [3]],
    ['object', z.object({ inner: pipe }), { inner: 3 }],
    ['catchall', z.object({}).catchall(pipe), { inner: 3 }],
    ['record value', z.record(z.string(), pipe), { inner: 3 }],
    [
      'record key',
      z.record(
        z.string().transform((key) => key.length),
        z.string(),
      ),
      { 3: '' },
    ],
    ['union', z.union([z.boolean(), pipe]), 3],
    ['intersection', z.intersection(pipe, z.unknown()), 3],
    ['intersection reversed', z.intersection(z.unknown(), pipe), 3],
    ['tuple', z.tuple([pipe]), [3]],
    ['tuple rest', z.tuple([z.string()], pipe), ['', 3]],
    ['lazy', z.lazy(() => pipe), 3],
  ])('allows outputs of a schema with a pipe: %s', async (_, schema, value) => {
    expect(await act(schema, value)).toEqual([]);
  });

  it('includes what is allowed by unions', async () => {
    const schema = z.union([z.literal('a'), z.literal('b')]);

    expect(await act(schema, 'c')).toEqual([
      'Invalid inferred value for --value ("c"): Invalid input: expected "a" or Invalid input: expected "b"',
    ]);
  });

  it('includes errors thrown by a schema', async () => {
    const schema = z.string().refine(() => {
      throw new Error('Oh no!');
    });

    expect(await act(schema, 'a')).toEqual(['Invalid inferred value for --value ("a"): Oh no!']);
  });

  it('allows any value for a recursive schema that never repeats', async () => {
    const createSchema = (): z.ZodType =>
      z.object({
        get child() {
          return createSchema().optional();
        },
      });

    expect(await act(createSchema(), {})).toEqual([]);
  });
});

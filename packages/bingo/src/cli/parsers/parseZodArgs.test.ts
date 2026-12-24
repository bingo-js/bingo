import { describe, expect, test } from 'vitest';
import { z } from 'zod';

import { parseZodArgs } from './parseZodArgs.ts';

describe(parseZodArgs, () => {
  test('boolean parsing success', async () => {
    const args = ['--value'];
    const options = { value: z.boolean() };

    const actual = await parseZodArgs(args, options);

    expect(actual).toEqual({ value: true });
  });

  test('union of booleans literal parsing success', async () => {
    const args = ['--value'];
    const options = { value: z.union([z.literal(false), z.literal(true)]) };

    const actual = await parseZodArgs(args, options);

    expect(actual).toEqual({ value: true });
  });

  test('optional string parsing success', async () => {
    const args = ['--value', 'abc'];
    const options = { value: z.string().optional() };

    const actual = await parseZodArgs(args, options);

    expect(actual).toEqual({ value: 'abc' });
  });

  test('default string parsing success', async () => {
    const args = ['--value', 'def'];
    const options = { value: z.string().default('abc') };

    const actual = await parseZodArgs(args, options);

    expect(actual).toEqual({ value: 'def' });
  });

  test('string parsing success', async () => {
    const args = ['--value', 'abc'];
    const options = { value: z.string() };

    const actual = await parseZodArgs(args, options);

    expect(actual).toEqual({ value: 'abc' });
  });

  test('string literal parsing success', async () => {
    const args = ['--value', 'abc'];
    const options = { value: z.literal('abc') };

    const actual = await parseZodArgs(args, options);

    expect(actual).toEqual({ value: 'abc' });
  });

  test.each([
    ['1', z.literal(1), 1],
    ['2', z.literal([1, 2]), 2],
    ['1', z.literal(1).optional(), 1],
    ['null', z.literal(null), null],
    ['auto', z.union([z.literal(1), z.literal('auto')]), 'auto'],
  ])('non-string literal given %s', async (provided, schema, expected) => {
    expect(await parseZodArgs(['--value', provided], { value: schema })).toEqual({
      value: expected,
    });
  });

  test('non-string literal without its flag', async () => {
    expect(await parseZodArgs([], { value: z.literal(1) })).toEqual({});
  });

  test('non-string literal with a value that is not allowed', async () => {
    const actual = await parseZodArgs(['--value', '2'], { value: z.literal(1) });

    expect((actual as Error).message).toMatchInlineSnapshot(
      `"Invalid value for --value ("2"): Invalid input: expected 1"`,
    );
  });

  test('object parsing failure', async () => {
    const args = ['--value'];
    const options = { value: z.object({}) };

    expect(await parseZodArgs(args, options)).toEqual({ value: true });
  });

  test('array of strings parsing success', async () => {
    const args = ['--value', 'abc', '--value', 'def'];
    const options = { value: z.array(z.string()) };

    const actual = await parseZodArgs(args, options);

    expect(actual).toEqual({ value: ['abc', 'def'] });
  });

  test('optional array of strings parsing success', async () => {
    const args = ['--value', 'abc', '--value', 'def'];
    const options = { value: z.array(z.string()).optional() };

    const actual = await parseZodArgs(args, options);

    expect(actual).toEqual({ value: ['abc', 'def'] });
  });

  test('array of unsupported objects parsing failure', async () => {
    const args = ['--value'];
    const options = { value: z.array(z.object({})) };

    expect(await parseZodArgs(args, options)).toEqual({ value: true });
  });

  test('enum parsing success', async () => {
    const options = { kind: z.enum(['library', 'web']) };

    expect(await parseZodArgs(['--kind', 'web'], options)).toEqual({ kind: 'web' });
    expect(await parseZodArgs(['--kind=web'], options)).toEqual({ kind: 'web' });
  });

  test('optional enum parsing success', async () => {
    const options = { kind: z.enum(['library', 'web']).optional() };

    expect(await parseZodArgs(['--kind', 'web'], options)).toEqual({ kind: 'web' });
  });

  test('default enum parsing success', async () => {
    const options = { kind: z.enum(['library', 'web']).default('library') };

    expect(await parseZodArgs(['--kind', 'web'], options)).toEqual({ kind: 'web' });
    expect(await parseZodArgs([], options)).toEqual({});
  });

  test('array of enums parsing success', async () => {
    const options = { kind: z.array(z.enum(['library', 'web'])) };

    expect(await parseZodArgs(['--kind', 'web', '--kind=library'], options)).toEqual({
      kind: ['web', 'library'],
    });
  });

  test('union containing an enum parsing success', async () => {
    const options = { kind: z.union([z.enum(['library', 'web']), z.literal('other')]) };

    expect(await parseZodArgs(['--kind', 'other'], options)).toEqual({ kind: 'other' });
  });

  test('enum with a value that is not allowed', async () => {
    const options = { kind: z.enum(['library', 'web']) };

    const actual = await parseZodArgs(['--kind=unknown'], options);

    expect(actual).toBeInstanceOf(Error);
    expect((actual as Error).message).toMatchInlineSnapshot(
      `"Invalid value for --kind ("unknown"): Invalid option: expected one of "library"|"web""`,
    );
  });

  test('enum without a value', async () => {
    const options = { kind: z.enum(['library', 'web']).optional() };

    const actual = await parseZodArgs(['--kind'], options);

    expect(actual).toBeInstanceOf(Error);
    expect((actual as Error).message).toMatchInlineSnapshot(`"--kind needs a value."`);
  });

  test('union with a value that is not allowed', async () => {
    const options = { kind: z.union([z.literal('library'), z.literal('web')]) };

    const actual = await parseZodArgs(['--kind', 'unknown'], options);

    expect(actual).toBeInstanceOf(Error);
  });

  test('number parsing success', async () => {
    const options = { port: z.number() };

    expect(await parseZodArgs(['--port', '3000'], options)).toEqual({ port: 3000 });
    expect(await parseZodArgs(['--port=3000'], options)).toEqual({ port: 3000 });
    expect(await parseZodArgs(['--port', '-5'], options)).toEqual({ port: -5 });
    expect(await parseZodArgs(['--port', '1.5'], options)).toEqual({ port: 1.5 });
    expect(await parseZodArgs(['--port', '0'], options)).toEqual({ port: 0 });
  });

  test('wrapped numbers parsing success', async () => {
    const args = ['--port', '3000'];

    expect(await parseZodArgs(args, { port: z.number().optional() })).toEqual({ port: 3000 });
    expect(await parseZodArgs(args, { port: z.number().default(1) })).toEqual({ port: 3000 });
    expect(await parseZodArgs(args, { port: z.number().nullable() })).toEqual({ port: 3000 });
    expect(await parseZodArgs(args, { port: z.number().prefault(1) })).toEqual({ port: 3000 });
    expect(await parseZodArgs(args, { port: z.number().readonly() })).toEqual({ port: 3000 });
    expect(await parseZodArgs(args, { port: z.int() })).toEqual({ port: 3000 });
  });

  test('array of numbers parsing success', async () => {
    const options = { port: z.array(z.number()) };

    expect(await parseZodArgs(['--port', '1', '--port=2'], options)).toEqual({ port: [1, 2] });
  });

  test('union containing a number parsing success', async () => {
    const options = { port: z.union([z.literal('auto'), z.number()]) };

    expect(await parseZodArgs(['--port', '3000'], options)).toEqual({ port: 3000 });
    expect(await parseZodArgs(['--port', 'auto'], options)).toEqual({ port: 'auto' });
  });

  test('union of a string and a number keeps a numeric string as a string', async () => {
    const options = { value: z.union([z.string(), z.number()]) };

    expect(await parseZodArgs(['--value', '3000'], options)).toEqual({ value: '3000' });
  });

  test.each([['--port='], ['--port', 'abc'], ['--port', ' '], ['--port', '1e999'], ['--port']])(
    'number given %s',
    async (...args) => {
      const actual = await parseZodArgs(args, { port: z.number().optional() });

      expect(actual).toBeInstanceOf(Error);
      expect((actual as Error).message).toContain('--port');
    },
  );

  test('number not matching its constraints', async () => {
    const actual = await parseZodArgs(['--port', '1.5'], { port: z.int() });

    expect(actual).toBeInstanceOf(Error);
  });

  test('piped schema is validated but its output is not used', async () => {
    const options = { port: z.string().transform(Number) };

    expect(await parseZodArgs(['--port', '3000'], options)).toEqual({ port: '3000' });
  });

  test('piped number schema', async () => {
    const options = { port: z.number().transform(String) };

    expect(await parseZodArgs(['--port', '3000'], options)).toEqual({ port: 3000 });
  });

  test.each([
    ['string first', z.union([z.string(), z.object({})])],
    ['object first', z.union([z.object({}), z.string()])],
    ['transformed', z.union([z.string(), z.object({})]).transform(() => ({}))],
    ['transformed member', z.union([z.object({}), z.string().transform(() => ({}))])],
    ['preprocessed', z.preprocess((value) => ({ value }), z.object({ value: z.string() }))],
    ['transformed prefault', z.string().transform(Number).prefault('1')],
  ])('schema accepting a string or a rich value: %s', async (_, value) => {
    expect(await parseZodArgs(['--value', 'abc'], { value })).toEqual({ value: 'abc' });
  });

  test('preprocessed boolean without a value', async () => {
    const options = { value: z.preprocess((value) => value, z.boolean()) };

    expect(await parseZodArgs(['--value', 'positional'], options)).toEqual({ value: true });
  });

  test('union of unsupported objects parsing failure', async () => {
    const options = { value: z.union([z.object({}), z.object({})]) };

    expect(await parseZodArgs(['--value'], options)).toEqual({ value: true });
  });

  test('refinement failure', async () => {
    const options = {
      name: z.string().refine((value) => value.startsWith('a'), 'Must start with a'),
    };

    expect(await parseZodArgs(['--name', 'abc'], options)).toEqual({ name: 'abc' });

    const actual = await parseZodArgs(['--name', 'xyz'], options);

    expect(actual).toBeInstanceOf(Error);
    expect((actual as Error).message).toContain('Must start with a');
  });

  test('async schema', async () => {
    const options = {
      name: z.string().refine(
        (value) =>
          new Promise<boolean>((resolve) => {
            setTimeout(() => {
              resolve(value === 'abc');
            }, 1);
          }),
      ),
    };

    expect(await parseZodArgs(['--name', 'abc'], options)).toEqual({ name: 'abc' });
    expect(await parseZodArgs(['--name', 'xyz'], options)).toBeInstanceOf(Error);
  });

  test('only provided flags are validated', async () => {
    const options = { kind: z.enum(['library', 'web']), port: z.number() };

    expect(await parseZodArgs(['--port', '3000'], options)).toEqual({ port: 3000 });
  });

  test('string without a value', async () => {
    const actual = await parseZodArgs(['--name'], { name: z.string() });

    expect(actual).toBeInstanceOf(Error);
    expect((actual as Error).message).toContain('--name');
  });

  test('unions allowing booleans without a value', async () => {
    const options = { value: z.union([z.boolean(), z.string()]) };

    expect(await parseZodArgs(['--value'], options)).toEqual({ value: true });
  });

  test('nullable string parsing success', async () => {
    expect(await parseZodArgs(['--name', 'abc'], { name: z.string().nullable() })).toEqual({
      name: 'abc',
    });
  });

  test.each([
    ['true', true],
    ['false', false],
  ])('boolean given %s', async (provided, expected) => {
    const args = [`--value=${provided}`];

    expect(await parseZodArgs(args, { value: z.boolean() })).toEqual({ value: expected });
    expect(await parseZodArgs(args, { value: z.boolean().default(true) })).toEqual({
      value: expected,
    });
    expect(
      await parseZodArgs(args, { value: z.union([z.literal(false), z.literal(true)]) }),
    ).toEqual({ value: expected });
    expect(await parseZodArgs(args, { value: z.string() })).toEqual({ value: provided });
  });

  test('boolean with a value that is not allowed', async () => {
    const actual = await parseZodArgs(['--value=yes'], { value: z.boolean() });

    expect((actual as Error).message).toMatchInlineSnapshot(
      `"Invalid value for --value ("yes"): Invalid input: expected boolean, received string"`,
    );
  });

  test('schema that throws', async () => {
    const options = {
      name: z.string().refine(() => {
        throw new Error('Oh no!');
      }),
    };

    const actual = await parseZodArgs(['--name=a'], options);

    expect(actual).toEqual(new Error('Oh no!'));
  });

  test('array without a value', async () => {
    const actual = await parseZodArgs(['--port'], { port: z.array(z.number()) });

    expect((actual as Error).message).toBe('--port needs a value.');
  });

  test('schema that throws a non-error', async () => {
    const options = {
      name: z.string().refine(() => {
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw 'Oh no!';
      }),
    };

    expect(await parseZodArgs(['--name=a'], options)).toEqual(new Error('Oh no!'));
  });

  test('multiple issues are all reported', async () => {
    const options = { name: z.string().min(5).regex(/^b/) };

    const actual = await parseZodArgs(['--name=a'], options);

    expect((actual as Error).message).toMatch(/; /);
  });

  test('union of a number and a string with a non-numeric value', async () => {
    const options = { value: z.union([z.number(), z.string()]) };

    expect(await parseZodArgs(['--value=abc'], options)).toEqual({ value: 'abc' });
  });

  test('union with an array option given a single value', async () => {
    const options = { value: z.union([z.literal('x'), z.array(z.number())]) };

    expect(await parseZodArgs(['--value=abc'], options)).toBeInstanceOf(Error);
  });
});

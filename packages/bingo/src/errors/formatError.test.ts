import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { formatError } from './formatError.ts';

const createError = (message: string, stackLines: string[] = [], properties: object = {}) =>
  Object.defineProperties(new Error(message), {
    ...Object.getOwnPropertyDescriptors({
      stack: [`Error: ${message}`, ...stackLines.map((line) => `    ${line}`)].join('\n'),
      ...properties,
    }),
  });

const hint = '(set DEBUG=bingo to show full stack traces)';

describe(formatError, () => {
  beforeEach(() => {
    vi.stubEnv('DEBUG', undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('includes nested causes', () => {
    const error = createError('Outer.', [], {
      cause: createError('Middle.', [], { cause: 'Inner.' }),
    });

    expect(formatError(error)).toBe('Error: Outer.\nCaused by: Error: Middle.\nCaused by: Inner.');
  });

  it('does not repeat a cause message that ends its parent message', () => {
    const error = createError('Block A failed: Oh no!', [], { cause: createError('Oh no!') });

    expect(formatError(error)).toBe('Error: Block A failed\nCaused by: Error: Oh no!');
  });

  it('does not repeat a cause string that ends its parent message', () => {
    const error = createError('Block A failed: Oh no!', [], { cause: 'Oh no!' });

    expect(formatError(error)).toBe('Error: Block A failed\nCaused by: Oh no!');
  });

  it('shows a stack frame as-is when its URL is malformed', () => {
    const error = createError('Oh no!', ['at a (file:///%E0%A4%A.js:1:2)']);

    expect(formatError(error)).toBe('Error: Oh no!\n    at a (file:///%E0%A4%A.js:1:2)');
  });

  it('skips an error that only repeats the message of its cause', () => {
    const error = createError('Oh no!', [], { cause: new TypeError('Oh no!') });

    expect(formatError(error)).toMatch(/^TypeError: Oh no!/);
  });

  it('includes both errors when an error with more details has the same message as its cause', () => {
    const cause = createError('Oh no!', [], { code: 'INNER' });

    expect(formatError(createError('Oh no!', [], { cause, code: 'OUTER' }))).toBe(
      'Error: Oh no! (OUTER)\nCaused by: Error: Oh no! (INNER)',
    );
    expect(formatError(createError('Oh no!', [], { cause, errors: ['a'] }))).toBe(
      'Error: Oh no!\n  - a\nCaused by: Error: Oh no! (INNER)',
    );
  });

  it('keeps the root message when there are too many causes to show', () => {
    let error = createError('Root.');
    for (let i = 0; i < 12; i += 1) {
      error = createError(`Level ${i.toString()}: ${error.message}`, [], { cause: error });
    }

    const actual = formatError(error);

    expect(actual).toContain('Root.');
    expect(actual).toContain('(further causes not shown)');
  });

  it('does not throw when the message cannot be read', () => {
    const error = Object.defineProperty(new Error('Oh no!'), 'message', {
      get: () => {
        throw new Error('Unexpected.');
      },
    });

    expect(formatError(error)).toBe('(error that could not be displayed)');
  });

  it('includes only the name when the message is empty', () => {
    const error = createError('', [], { errors: [createError('First.')] });

    expect(formatError(error)).toBe('Error\n  - Error: First.');
  });

  it('stops at circular causes', () => {
    const error = createError('a');
    error.cause = createError('b', [], { cause: error });

    expect(formatError(error)).toBe(
      'Error: a\nCaused by: Error: b\nCaused by: Error: a (already shown)',
    );
  });

  it('includes aggregated errors', () => {
    const error = new AggregateError([createError('a'), 'b'], 'Both failed.');
    delete error.stack;

    expect(formatError(error)).toBe('AggregateError: Both failed.\n  - Error: a\n  - b');
  });

  it('limits the total number of errors', () => {
    const create = (depth: number): Error =>
      new AggregateError(
        Array.from({ length: 6 }, () => (depth ? create(depth - 1) : new Error('leaf'))),
        'branch',
      );

    const actual = formatError(create(4));

    expect(actual.match(/(?:AggregateError|Error): /g)).toHaveLength(10);
    expect(actual).toContain('more not shown)');
  });

  it('only includes stack frames from outside node_modules or the running template', () => {
    const error = createError('Oh no!', [
      'at read (/repo/node_modules/dependency/index.js:1:2)',
      'at local (/repo/config.js:1:2)',
      'at pnpm (/repo/node_modules/.pnpm/a@1/node_modules/@scope/create-a/index.js:1:2)',
      String.raw`at windows (C:\repo\node_modules\@scope\create-a\index.js:1:2)`,
      'at engine (/repo/node_modules/bingo/index.js:1:2)',
      'at node:internal/main:1:2',
      'at Array.map (<anonymous>)',
    ]);

    expect(formatError(error, { from: '@scope/create-a' })).toBe(
      [
        'Error: Oh no!',
        '    at local (/repo/config.js:1:2)',
        '    at pnpm (@scope/create-a/index.js:1:2)',
        String.raw`    at windows (@scope\create-a\index.js:1:2)`,
        hint,
      ].join('\n'),
    );
  });

  it('converts file URLs in stack frames to paths', () => {
    const error = createError('Oh no!', [`at local (${import.meta.url}:1:2)`]);

    expect(formatError(error)).toBe(
      `Error: Oh no!\n    at local (${fileURLToPath(import.meta.url)}:1:2)`,
    );
  });

  it('includes up to three stack frames', () => {
    const frames = [1, 2, 3, 4, 5].map((line) => `at run (/repo/config.js:${line.toString()}:1)`);

    expect(formatError(createError('Oh no!', frames))).toBe(
      ['Error: Oh no!', ...frames.slice(0, 3).map((frame) => `    ${frame}`), hint].join('\n'),
    );
  });

  it('does not treat stack traces inside messages as stack frames', () => {
    const error = createError('stderr:\n    at inner (/a.js:1:2)', ['at outer (/b.js:1:2)']);

    expect(formatError(error)).toBe(
      'Error: stderr:\n    at inner (/a.js:1:2)\n    at outer (/b.js:1:2)',
    );
  });

  it.each(['bingo', '*', 'other,bingo', 'bingo*', 'bingo:*'])(
    'includes all stack frames when DEBUG is %s',
    (value) => {
      vi.stubEnv('DEBUG', value);

      const frames = ['at a (/node_modules/a/index.js:1:2)', 'at node:internal/main:1:2'];

      expect(formatError(createError('Oh no!', frames))).toBe(
        ['Error: Oh no!', ...frames.map((frame) => `    ${frame}`)].join('\n'),
      );
    },
  );

  it.each(['other', 'not-bingo'])('hides stack frames when DEBUG is %s', (value) => {
    vi.stubEnv('DEBUG', value);

    expect(formatError(createError('Oh no!', ['at node:internal/main:1:2']))).toContain(hint);
  });

  it.each([
    [{ code: 'ENOENT' }, 'Error: Oh no! (ENOENT)'],
    [{ status: 404 }, 'Error: Oh no! (404)'],
    [{ code: 123 }, 'Error: Oh no!'],
  ])('handles an identifier in %o', (properties, expected) => {
    expect(formatError(createError('Oh no!', [], properties))).toBe(expected);
  });

  it('includes nested Zod issues', () => {
    const { error } = z
      .object({ a: z.enum(['b']), c: z.union([z.string(), z.object({ d: z.string() })]) })
      .safeParse({ c: { d: 1 } });

    expect(formatError(error)).toContain(
      [
        'ZodError:',
        '  a: Invalid input: expected "b"',
        '  c: Invalid input: expected string, received object',
        '  c.d: Invalid input: expected string, received number',
      ].join('\n'),
    );
  });

  it('includes Zod issues without a path', () => {
    const { error } = z.string().safeParse(1);

    expect(formatError(error)).toContain(
      'ZodError:\n  Invalid input: expected string, received number',
    );
  });

  it.each([
    createError('Oh no!', [], { request: { headers: { authorization: 'token SECRET\n' } } }),
    createError('Oh no!', [], { cause: { headers: { authorization: 'SECRET' } } }),
    { headers: { authorization: 'SECRET' } },
    ['SECRET'],
  ])('does not include properties that may be secrets', (error) => {
    expect(formatError(error)).not.toContain('SECRET');
  });

  it('formats errors from other realms', () => {
    const error: unknown = vm.runInNewContext('new RangeError("Oh no!")');

    expect(formatError(error)).toMatch(/^RangeError: Oh no!/);
  });

  it.each([
    [
      'a throwing cause',
      Object.defineProperty(new Error('Oh no!'), 'cause', {
        get: () => {
          throw new Error('Unexpected.');
        },
      }),
    ],
    ['malformed issues', createError('Oh no!', [], { issues: ['a'] })],
    ['malformed Zod issues', createError('Oh no!', [], { issues: ['a'], name: 'ZodError' })],
    ['malformed errors', createError('Oh no!', [], { errors: 'a' })],
    ['a missing stack', createError('Oh no!', [], { stack: undefined })],
    ['a message-like object', { message: 'Oh no!' }],
  ])('keeps the message when given %s', (_, error) => {
    expect(formatError(error)).toContain('Oh no!');
  });
});

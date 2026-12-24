import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { promptForOptionSchema } from './promptForOptionSchema.ts';

const mockCancel = Symbol('cancel');
const mockConfirm = vi.fn();
const mockSelect = vi.fn();
const mockText = vi.fn();

vi.mock('@clack/prompts', () => ({
  get confirm() {
    return mockConfirm;
  },
  isCancel: (value: unknown) => value === mockCancel,
  get select() {
    return mockSelect;
  },
  get text() {
    return mockText;
  },
}));

describe(promptForOptionSchema, () => {
  it('selects from the literals when the schema is a union of literals', async () => {
    mockSelect.mockResolvedValueOnce('private');

    const actual = await promptForOptionSchema(
      'type',
      z.union([z.literal('public'), z.literal('private')]),
      'package type',
      undefined,
    );

    expect(actual).toBe('private');
    expect(mockSelect).toHaveBeenCalledWith({
      initialValue: undefined,
      message: 'What will the package type be? (--type)',
      options: [{ value: 'public' }, { value: 'private' }],
    });
  });

  it('selects from the values when the schema is an enum', async () => {
    mockSelect.mockResolvedValueOnce('restricted');

    const actual = await promptForOptionSchema(
      'access',
      z.enum(['public', 'restricted']),
      undefined,
      undefined,
    );

    expect(actual).toBe('restricted');
    expect(mockSelect).toHaveBeenCalledWith({
      initialValue: undefined,
      message: 'What will the --access be?',
      options: [{ value: 'public' }, { value: 'restricted' }],
    });
  });

  it('prompts for the inner schema when the schema has a default', async () => {
    mockSelect.mockResolvedValueOnce('public');

    const actual = await promptForOptionSchema(
      'type',
      z
        .union([z.literal('public'), z.literal('private')])
        .describe('package type')
        .default('public'),
      undefined,
      'public',
    );

    expect(actual).toBe('public');
    expect(mockSelect).toHaveBeenCalledWith({
      initialValue: 'public',
      message: 'What will the package type be? (--type)',
      options: [{ value: 'public' }, { value: 'private' }],
    });
  });

  it('confirms when the schema is a boolean', async () => {
    mockConfirm.mockResolvedValueOnce(true);

    const actual = await promptForOptionSchema('published', z.boolean(), undefined, false);

    expect(actual).toBe(true);
  });

  it('prompts for text when the schema is a number', async () => {
    mockText.mockResolvedValueOnce('123');

    const actual = await promptForOptionSchema('count', z.number(), undefined, undefined);

    expect(actual).toBe(123);
  });

  it('returns the cancellation when the prompt is cancelled', async () => {
    mockSelect.mockResolvedValueOnce(mockCancel);

    const actual = await promptForOptionSchema(
      'access',
      z.enum(['public', 'restricted']),
      undefined,
      undefined,
    );

    expect(actual).toBe(mockCancel);
  });

  it('returns the cancellation when a prompt for a transformed number is cancelled', async () => {
    mockText.mockResolvedValueOnce(mockCancel);

    const actual = await promptForOptionSchema(
      'count',
      z.number().transform(String),
      undefined,
      undefined,
    );

    expect(actual).toBe(mockCancel);
  });

  it('prompts for text when the schema is a string', async () => {
    mockText.mockResolvedValueOnce('My Title');

    const actual = await promptForOptionSchema('title', z.string(), 'repository title', undefined);

    expect(actual).toBe('My Title');
    expect(mockText).toHaveBeenCalledWith({
      message: 'What will the repository title be? (--title)',
      placeholder: undefined,
      validate: expect.any(Function),
    });
  });

  it('returns the provided text before transforms when the schema is a transformed union', async () => {
    mockText.mockResolvedValueOnce('a@b.c');

    const actual = await promptForOptionSchema(
      'email',
      z
        .union([z.string(), z.object({ npm: z.string() })])
        .transform((email) => (typeof email === 'string' ? { npm: email } : email)),
      undefined,
      undefined,
    );

    expect(actual).toBe('a@b.c');
    expect(mockSelect).not.toHaveBeenCalled();
  });

  it('selects from the values when the schema is a transformed enum', async () => {
    mockSelect.mockResolvedValueOnce('public');

    const actual = await promptForOptionSchema(
      'access',
      z.enum(['public', 'restricted']).transform((access) => access.length),
      undefined,
      undefined,
    );

    expect(actual).toBe('public');
    expect(mockSelect).toHaveBeenCalledWith(
      expect.objectContaining({ options: [{ value: 'public' }, { value: 'restricted' }] }),
    );
  });

  it('validates numbers with the schema when the schema is a transformed number', async () => {
    mockText.mockResolvedValueOnce('123');

    const actual = await promptForOptionSchema(
      'count',
      z.number().max(200).transform(String),
      undefined,
      undefined,
    );
    const { validate } = mockText.mock.lastCall?.[0] as {
      validate: (text: string) => Promise<string | undefined>;
    };

    expect(actual).toBe(123);
    expect(await validate('123')).toBeUndefined();
    expect(await validate('201')).toMatch(/Too big/);
  });

  it('prompts for text when the schema is a union of a literal and a string', async () => {
    mockText.mockResolvedValueOnce('abc');

    const actual = await promptForOptionSchema(
      'title',
      z.union([z.literal('auto'), z.string()]),
      undefined,
      undefined,
    );

    expect(actual).toBe('abc');
    expect(mockSelect).not.toHaveBeenCalled();
  });

  it('does not use a placeholder when the default value is not a string', async () => {
    mockText.mockResolvedValueOnce('a,b');

    await promptForOptionSchema(
      'words',
      z
        .string()
        .transform((words) => words.split(','))
        .default(['abc']),
      undefined,
      ['abc'],
    );

    expect(mockText).toHaveBeenCalledWith(expect.objectContaining({ placeholder: undefined }));
  });

  it('coerces text when the schema is a union of a number and an object', async () => {
    mockText.mockResolvedValueOnce('3000');

    const actual = await promptForOptionSchema(
      'port',
      z.union([z.number(), z.object({ port: z.number() })]).transform((port) => ({ port })),
      undefined,
      undefined,
    );
    const { validate } = mockText.mock.lastCall?.[0] as {
      validate: (text: string) => Promise<string | undefined>;
    };

    expect(actual).toBe(3000);
    expect(await validate('3000')).toBeUndefined();
    expect(await validate('abc')).toBe('Invalid input');
  });

  it('returns the literal when the schema is a union of non-string literals', async () => {
    mockSelect.mockResolvedValueOnce('2');

    const actual = await promptForOptionSchema(
      'version',
      z.union([z.literal(1), z.literal(2)]),
      undefined,
      undefined,
    );

    expect(actual).toBe(2);
  });

  it('does not use an initial value when a boolean schema transforms its default', async () => {
    mockConfirm.mockResolvedValueOnce(true);

    await promptForOptionSchema(
      'published',
      z
        .boolean()
        .transform((published) => (published ? 'yes' : 'no'))
        .default('no'),
      undefined,
      'no',
    );

    expect(mockConfirm).toHaveBeenCalledWith(expect.objectContaining({ initialValue: undefined }));
  });
});

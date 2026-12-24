import type { Octokit } from 'octokit';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createTemplate } from '../../creators/createTemplate.ts';
import type { SystemContext } from '../../types/system.ts';
import { promptForOptionSchemas } from './promptForOptionSchemas.ts';

const mockCancel = Symbol('cancel');
const mockWarn = vi.fn();

vi.mock('@clack/prompts', () => ({
  isCancel: (value: unknown) => value === mockCancel,
  get log() {
    return { warn: mockWarn };
  },
}));

const mockPromptForOptionSchema = vi.fn();

vi.mock('./promptForOptionSchema.js', () => ({
  get promptForOptionSchema() {
    return mockPromptForOptionSchema;
  },
}));

const directory = 'my-directory';

const system: SystemContext = {
  directory,
  display: { item: vi.fn(), log: vi.fn() },
  fetchers: {
    fetch: vi.fn(),
    octokit: {} as Octokit,
  },
  fs: {
    glob: vi.fn(),
    readDirectory: vi.fn(),
    readFile: vi.fn(),
    removeFile: vi.fn(),
    writeDirectory: vi.fn(),
    writeFile: vi.fn(),
  },
  runner: vi.fn(),
  take: vi.fn(),
};

describe(promptForOptionSchemas, () => {
  it('does not prompt when an optional option has no default', async () => {
    const template = createTemplate({
      options: { value: z.string().optional() },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { directory },
      prompted: {},
    });
    expect(mockPromptForOptionSchema).not.toHaveBeenCalled();
  });

  it('does not prompt when an option already has an existing value', async () => {
    const template = createTemplate({
      options: { value: z.string() },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: { value: 'abc' },
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { directory, value: 'abc' },
      prompted: {},
    });
    expect(mockPromptForOptionSchema).not.toHaveBeenCalled();
  });

  it("prompts with the schema's description and default when an option is required", async () => {
    mockPromptForOptionSchema.mockResolvedValueOnce('prompted value');
    const template = createTemplate({
      options: {
        value: z.string().describe('very cool value').default('abc'),
      },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { directory, value: 'prompted value' },
      prompted: { value: 'prompted value' },
    });
    expect(mockPromptForOptionSchema).toHaveBeenCalledWith(
      'value',
      template.options.value,
      'very cool value',
      'abc',
    );
  });

  it('prompts again when the schema does not allow a prompted value', async () => {
    mockPromptForOptionSchema.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const template = createTemplate({
      options: { accept: z.boolean().refine((value) => value, 'You must accept.') },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { accept: true, directory },
      prompted: { accept: true },
    });
    expect(mockWarn.mock.calls).toEqual([['You must accept.']]);
  });

  it('returns cancelled when a prompt is cancelled', async () => {
    mockPromptForOptionSchema.mockResolvedValueOnce(mockCancel);
    const template = createTemplate({
      options: { value: z.string() },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      system,
    });

    expect(actual).toEqual({ cancelled: true, prompted: {} });
  });

  it('does not prompt or fill in a value when a provided option was transformed to undefined', async () => {
    const template = createTemplate({
      options: {
        optional: z
          .string()
          .optional()
          .transform((value) => (value === 'none' ? undefined : (value ?? 'fallback'))),
        required: z.string().transform((value) => (value === 'none' ? undefined : value)),
      },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      provided: { optional: 'none', required: 'none' },
      system,
    });

    expect(actual).toEqual({ cancelled: false, completed: { directory }, prompted: {} });
    expect(mockPromptForOptionSchema).not.toHaveBeenCalled();
  });

  it('prompts when the schema throws an error for an omitted value', async () => {
    mockPromptForOptionSchema.mockResolvedValueOnce('a,b');
    const template = createTemplate({
      options: {
        value: z.preprocess((value) => (value as string).split(','), z.array(z.string())),
      },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { directory, value: ['a', 'b'] },
      prompted: { value: 'a,b' },
    });
  });

  it('leaves out an omitted option when its schema would coerce undefined', async () => {
    const template = createTemplate({
      options: { value: z.coerce.string() },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      system,
    });

    expect(actual).toEqual({ cancelled: false, completed: { directory }, prompted: {} });
  });

  it('transforms prompted values only for completed options', async () => {
    mockPromptForOptionSchema.mockResolvedValueOnce('abc');
    const template = createTemplate({
      options: { value: z.string().transform((value) => Promise.resolve(value.length)) },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { directory, value: 3 },
      prompted: { value: 'abc' },
    });
  });

  it('uses the transformed value of an omitted option when it does not need to be prompted for', async () => {
    const template = createTemplate({
      options: {
        optional: z
          .string()
          .optional()
          .transform((value) => value?.length ?? 0),
        withDefault: z
          .string()
          .default('abc')
          .optional()
          .transform((value) => value?.length ?? 0),
      },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { directory, optional: 0, withDefault: 3 },
      prompted: {},
    });
    expect(mockPromptForOptionSchema).not.toHaveBeenCalled();
  });
});

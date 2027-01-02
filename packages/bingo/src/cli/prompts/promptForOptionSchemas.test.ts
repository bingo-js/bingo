import type { Octokit } from 'octokit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createTemplate } from '../../creators/createTemplate.ts';
import type { SystemContext } from '../../types/system.ts';
import { promptForOptionSchemas } from './promptForOptionSchemas.ts';

const mockCancel = Symbol('cancel');

vi.mock('@clack/prompts', () => ({
  isCancel: (value: unknown) => value === mockCancel,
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
  beforeEach(() => {
    process.stdin.isTTY = true;
  });

  it('does not prompt when an optional option has no default', async () => {
    const template = createTemplate({
      options: { value: z.string().optional() },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      provided: {},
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
      provided: { value: 'abc' },
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { directory, value: 'abc' },
      prompted: {},
    });
    expect(mockPromptForOptionSchema).not.toHaveBeenCalled();
  });

  it('does not prompt when a provided option was transformed to undefined', async () => {
    const template = createTemplate({
      options: {
        value: z.string().transform((value) => (value === 'none' ? undefined : value)),
      },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      provided: { value: 'none' },
      system,
    });

    expect(actual).toEqual({ cancelled: false, completed: { directory }, prompted: {} });
    expect(mockPromptForOptionSchema).not.toHaveBeenCalled();
  });

  it('prompts when an existing option is undefined because it was not provided', async () => {
    mockPromptForOptionSchema.mockResolvedValueOnce('prompted value');
    const template = createTemplate({
      options: { value: z.string() },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: { value: undefined },
      provided: { value: undefined },
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { directory, value: 'prompted value' },
      prompted: { value: 'prompted value' },
    });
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
      provided: {},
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

  it('returns cancelled when a prompt is cancelled', async () => {
    mockPromptForOptionSchema.mockResolvedValueOnce(mockCancel);
    const template = createTemplate({
      options: { value: z.string() },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      provided: {},
      system,
    });

    expect(actual).toEqual({ cancelled: true, prompted: {} });
  });

  it('transforms prompted values only for completed options', async () => {
    mockPromptForOptionSchema.mockResolvedValueOnce('3');
    const template = createTemplate({
      options: { value: z.number().transform((value) => value * 2) },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      provided: {},
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { directory, value: 6 },
      prompted: { value: '3' },
    });
  });

  it('leaves out omitted options when their schemas do not have a value for them', async () => {
    const template = createTemplate({
      options: { coerced: z.coerce.string(), optional: z.string().optional() },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      provided: {},
      system,
    });

    expect(actual).toStrictEqual({ cancelled: false, completed: { directory }, prompted: {} });
  });

  it('uses the transformed value of an omitted option when it does not need to be prompted for', async () => {
    const template = createTemplate({
      options: {
        optional: z
          .string()
          .optional()
          .transform((value) => value?.length ?? 0),
      },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      provided: {},
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { directory, optional: 0 },
      prompted: {},
    });
    expect(mockPromptForOptionSchema).not.toHaveBeenCalled();
  });

  it('uses defaults without prompting when there is no terminal', async () => {
    process.stdin.isTTY = false;
    const template = createTemplate({
      options: { existing: z.string(), value: z.string().default('abc') },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: { existing: 'def' },
      provided: {},
      system,
    });

    expect(actual).toEqual({
      cancelled: false,
      completed: { directory, existing: 'def', value: 'abc' },
      prompted: {},
    });
    expect(mockPromptForOptionSchema).not.toHaveBeenCalled();
  });

  it('returns an error without prompting when required options are missing and there is no terminal', async () => {
    process.stdin.isTTY = false;
    const template = createTemplate({
      options: { first: z.string(), second: z.number(), value: z.string().default('abc') },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      provided: {},
      system,
    });

    expect(actual).toEqual(
      expect.objectContaining({
        message: expect.stringContaining('Missing required options: --first, --second.'),
      }),
    );
    expect(mockPromptForOptionSchema).not.toHaveBeenCalled();
  });

  it('transforms defaults without prompting when there is no terminal', async () => {
    process.stdin.isTTY = false;
    const template = createTemplate({
      options: {
        value: z
          .string()
          .transform((value) => value.length)
          .prefault('abc'),
      },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      provided: {},
      system,
    });

    expect(actual).toEqual({ cancelled: false, completed: { directory, value: 3 }, prompted: {} });
    expect(mockPromptForOptionSchema).not.toHaveBeenCalled();
  });

  it('does not return an error when a provided option was transformed to undefined and there is no terminal', async () => {
    process.stdin.isTTY = false;
    const template = createTemplate({
      options: {
        value: z.string().transform((value) => (value === 'none' ? undefined : value)),
      },
      produce: vi.fn(),
    });

    const actual = await promptForOptionSchemas(template, {
      existing: {},
      provided: { value: 'none' },
      system,
    });

    expect(actual).toEqual({ cancelled: false, completed: { directory }, prompted: {} });
  });
});

import type { Octokit } from 'octokit';
import { assertType, describe, expect, it, test, vi } from 'vitest';
import { z } from 'zod';

import { createTemplate } from '../creators/createTemplate.ts';
import type { AnyShape, InferredObject } from '../types/shapes.ts';
import type { Template } from '../types/templates.ts';
import { runTemplate } from './runTemplate.ts';

const mockApplyScriptsToSystem = vi.fn().mockResolvedValue([]);

vi.mock('get-github-auth-token', () => ({
  getGitHubAuthToken: () => Promise.resolve({ succeeded: false }),
}));

vi.mock('./applyScriptsToSystem', () => ({
  scriptStatus: {
    success: 0,
    error: 1,
  },
  get applyScriptsToSystem() {
    return mockApplyScriptsToSystem;
  },
}));

const createSystem = () => ({
  fetchers: {
    fetch: noop('fetch'),
    octokit: {} as Octokit,
  },
  fs: {
    glob: noop('glob'),
    readDirectory: noop('readDirectory'),
    readFile: noop('readFile'),
    removeFile: vi.fn(),
    writeDirectory: vi.fn(),
    writeFile: vi.fn(),
  },
  runner: noop('runner'),
});

const noop = (label: string) => vi.fn().mockReturnValue(`Not implemented: ${label}`);

describe(runTemplate, () => {
  it('returns failure suggestions without mutating the produced creation', async () => {
    const creation = {
      scripts: [
        {
          commands: ['setup'],
          onFailSuggestion: 'Run setup again.',
        },
      ],
      suggestions: ['Existing suggestion'],
    };
    const template = createTemplate({
      about: { name: 'Test Template' },
      options: {
        title: z.string(),
      },
      produce: () => creation,
    });

    const system = createSystem();
    mockApplyScriptsToSystem.mockResolvedValueOnce([{ status: 1, suggestion: 'Run setup again.' }]);

    await expect(
      runTemplate(template, {
        options: { title: 'abc' },
        ...system,
      }),
    ).resolves.toMatchObject({
      suggestions: ['Existing suggestion', 'Run setup again.'],
    });

    expect(creation.suggestions).toEqual(['Existing suggestion']);
  });

  it('returns a request failure suggestion when an Octokit request rejects', async () => {
    const template = createTemplate({
      about: { name: 'Test Template' },
      options: {},
      produce: () => ({
        requests: [
          {
            endpoint: 'POST /repos/{owner}/{repo}/rulesets',
            onFailSuggestion: 'Add the ruleset by hand.',
            parameters: { enforcement: 'active', name: 'main', owner: 'owner', repo: 'repo' },
            type: 'octokit',
          },
        ],
      }),
    });

    const system = createSystem();
    system.fetchers.octokit = {
      request: vi.fn().mockRejectedValueOnce(new Error('Upgrade to GitHub Pro')),
    } as unknown as Octokit;

    await expect(runTemplate(template, { options: {}, ...system })).resolves.toMatchObject({
      suggestions: ['Add the ruleset by hand.'],
    });
  });

  test('production', async () => {
    const template = createTemplate({
      about: { name: 'Test Template' },
      options: {
        title: z.string(),
      },
      produce: ({ options }) => ({
        files: {
          'README.md': `# ${options.title}`,
        },
      }),
    });

    const system = createSystem();

    const creation = await runTemplate(template, {
      options: { title: 'abc' },
      ...system,
    });

    expect(creation).not.toHaveProperty('suggestions');

    expect({
      writeDirectory: system.fs.writeDirectory.mock.calls,
      writeFile: system.fs.writeFile.mock.calls,
    }).toMatchInlineSnapshot(`
			{
			  "writeDirectory": [
			    [
			      ".",
			    ],
			  ],
			  "writeFile": [
			    [
			      "README.md",
			      "# abc",
			    ],
			  ],
			}
		`);
  });

  it('provides empty options when settings are not provided', async () => {
    const produce = vi.fn().mockReturnValue({});

    await runTemplate(createTemplate({ produce }));

    expect(produce).toHaveBeenCalledWith(expect.objectContaining({ directory: '.', options: {} }));
  });

  it.each(['setup', 'transition'] as const)(
    'provides empty options to produce and %s without modifying settings when options are not provided',
    async (mode) => {
      const augmenter = vi.fn().mockReturnValue({});
      const produce = vi.fn().mockReturnValue({});
      const settings = { mode, ...createSystem() };
      const original = { ...settings };

      await runTemplate(createTemplate({ produce, [mode]: augmenter }), settings);

      expect(produce).toHaveBeenCalledWith(expect.objectContaining({ options: {} }));
      expect(augmenter).toHaveBeenCalledWith(expect.objectContaining({ options: {} }));
      expect(settings).toEqual(original);
    },
  );

  it('only requires settings for templates with required options', () => {
    const produce = () => ({});
    const none = createTemplate({ produce });
    const empty = createTemplate({ options: {}, produce });
    const optional = createTemplate({ options: { value: z.string().optional() }, produce });
    const required = createTemplate({
      options: { extra: z.string().optional(), value: z.string() },
      produce,
    });
    const defaulted = createTemplate({ options: { value: z.string().default('abc') }, produce });

    assertType(async () => {
      await runTemplate(none);
      await runTemplate(none, {});
      await runTemplate(none, { options: {} });
      await runTemplate(empty);
      await runTemplate(empty, {});
      await runTemplate(optional);
      await runTemplate(optional, {});
      await runTemplate(optional, { options: {} });
      await runTemplate(optional, { options: { value: 'abc' } });
      await runTemplate(required, { options: { value: 'abc' } });
      await runTemplate(defaulted, { options: { value: 'abc' } });

      // @ts-expect-error -- Provided options must match the template's options.
      await runTemplate(optional, { options: { value: 123 } });

      // @ts-expect-error -- Settings are required for a template with required options.
      await runTemplate(required);

      // @ts-expect-error -- Options are required for a template with required options.
      await runTemplate(required, {});

      // @ts-expect-error -- All required options must be provided.
      await runTemplate(required, { options: {} });

      // @ts-expect-error -- Settings are required because defaults aren't applied.
      await runTemplate(defaulted);

      // @ts-expect-error -- Options are required because defaults aren't applied.
      await runTemplate(defaulted, {});

      // @ts-expect-error -- Options with defaults must be provided because defaults aren't applied.
      await runTemplate(defaulted, { options: {} });
    });
  });

  it('allows generic functions to pass complete settings', () => {
    assertType(
      async <OptionsShape extends AnyShape, Refinements>(
        template: Template<OptionsShape, Refinements>,
        options: InferredObject<OptionsShape>,
      ) => await runTemplate(template, { options }),
    );
  });
});

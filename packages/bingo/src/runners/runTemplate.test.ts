import type { Octokit } from 'octokit';
import { describe, expect, it, test, vi } from 'vitest';
import { z } from 'zod';

import { createTemplate } from '../creators/createTemplate.ts';
import { runTemplate } from './runTemplate.ts';

const mockApplyScriptsToSystem = vi.fn().mockResolvedValue([]);

vi.mock('./applyScriptsToSystem', () => ({
  scriptStatus: {
    success: 0,
    error: 1,
  },
  get applyScriptsToSystem() {
    return mockApplyScriptsToSystem;
  },
}));

function createSystem() {
  return {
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
  };
}

function noop(label: string) {
  return vi.fn().mockReturnValue(`Not implemented: ${label}`);
}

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
      produce() {
        return creation;
      },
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

  test('production', async () => {
    const template = createTemplate({
      about: { name: 'Test Template' },
      options: {
        title: z.string(),
      },
      produce({ options }) {
        return {
          files: {
            'README.md': `# ${options.title}`,
          },
        };
      },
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
});

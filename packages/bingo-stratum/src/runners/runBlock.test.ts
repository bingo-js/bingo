import type { Octokit } from 'octokit';
import { describe, expect, test, vi } from 'vitest';
import { z } from 'zod';

import { createBase } from '../creators/createBase.ts';
import { runBlock } from './runBlock.ts';

const base = createBase({
  options: {
    title: z.string(),
  },
});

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

describe(runBlock, () => {
  test('Block without Props', async () => {
    const block = base.createBlock({
      produce: ({ options }) => ({
        files: {
          'README.md': `# ${options.title}`,
        },
      }),
    });

    const system = createSystem();

    await runBlock(block, {
      options: { title: 'abc' },
      ...system,
    });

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

  test('returns failure suggestions without mutating the produced creation', async () => {
    const creation = {
      scripts: [
        {
          commands: ['setup'],
          onFailSuggestion: 'Run setup again.',
        },
      ],
      suggestions: ['Existing suggestion'],
    };
    const block = base.createBlock({
      produce: () => creation,
    });

    const result = await runBlock(block, {
      options: { title: 'abc' },
      ...createSystem(),
      runner: vi.fn().mockResolvedValue(new Error('Failed')),
    });

    expect(result).toEqual({
      scripts: creation.scripts,
      suggestions: ['Existing suggestion', 'Run setup again.'],
    });
    expect(creation.suggestions).toEqual(['Existing suggestion']);
  });

  test('returns the produced creation when there are no new suggestions', async () => {
    const creation = { files: { 'README.md': '# abc' } };
    const block = base.createBlock({
      produce: () => creation,
    });

    const result = await runBlock(block, {
      options: { title: 'abc' },
      ...createSystem(),
    });

    expect(result).toBe(creation);
  });

  describe('Block with Props', () => {
    const block = base.createBlock({
      props: {
        descriptions: z.array(z.string()).default([]),
      },
      produce: ({ options, props }) => ({
        files: {
          'README.md': `# ${options.title}\n${props.descriptions.join('\n')}`,
        },
      }),
    });

    test('default Prop value', async () => {
      const system = createSystem();

      await runBlock(block, {
        options: { title: 'abc' },
        ...system,
      });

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
				      "# abc
				",
				    ],
				  ],
				}
			`);
    });

    test('provided Prop value', async () => {
      const system = createSystem();

      await runBlock(block, {
        props: {
          descriptions: ['def'],
        },
        options: { title: 'abc' },
        ...system,
      });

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
				      "# abc
				def",
				    ],
				  ],
				}
			`);
    });
  });
});

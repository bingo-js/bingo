import { stripVTControlCharacters } from 'node:util';

import { describe, expect, it, test, vi } from 'vitest';
import { z } from 'zod';

import { createTemplate } from '../../creators/createTemplate.ts';
import { cliArgsOptions } from '../cliArgsOptions.ts';
import { logHelpText } from './logHelpText.ts';

const mockLog = {
  info: vi.fn<(message: string) => void>(),
  message: vi.fn<(message: string) => void>(),
};

vi.mock('@clack/prompts', () => ({
  get log() {
    return mockLog;
  },
}));

const narrowedTypes = new Map([
  ['mode', '"setup" | "transition"'],
  ['repo-visibility', '"public" | "private" | "internal"'],
]);

describe(logHelpText, () => {
  it('prints every CLI flag with its parsed type', () => {
    logHelpText(
      'setup',
      './template.js',
      createTemplate({
        produce: vi.fn(),
      }),
    );

    const [[formattedMessage]] = mockLog.message.mock.calls;
    const message = stripVTControlCharacters(formattedMessage);
    const missing = Object.entries(cliArgsOptions)
      .map(([flag, { type }]) => `--${flag} (${narrowedTypes.get(flag) ?? type})`)
      .filter((expected) => !message.includes(expected));

    expect(missing).toEqual([]);
  });

  test('anonymous template with no options', () => {
    logHelpText(
      'setup',
      './template.js',
      createTemplate({
        produce: vi.fn(),
      }),
    );

    expect(mockLog.info.mock.calls.map(([message]) => [stripVTControlCharacters(message)]))
      .toMatchInlineSnapshot(`
      [
        [
          "Running --help for --mode setup.",
        ],
      ]
    `);
    expect(mockLog.message.mock.calls.map(([message]) => [stripVTControlCharacters(message)]))
      .toMatchInlineSnapshot(`
      [
        [
          "Bingo template options:

        --directory (string): What local directory path to run under
            npx ./template.js --directory my-fancy-project

        --help (boolean): Prints help text.
            npx ./template.js --help

        --mode ("setup" | "transition"): Which mode to run in.
            npx ./template.js --mode setup
            npx ./template.js --mode transition

        --offline (boolean): Whether to run in an "offline" mode that skips network requests.
            npx ./template.js --offline

        --owner (string): What GitHub organization or user the repository will be under.
            npx ./template.js --owner my-org

        --remote (boolean): Whether to create a remote repository on GitHub if one does not already exist.
            npx ./template.js --remote

        --repo-visibility ("public" | "private" | "internal"): Whether a newly created remote repository should be public, private, or internal. Requires --remote.
            npx ./template.js --repo-visibility private

        --repository (string): What the repository will be named.
            npx ./template.js --repository my-fancy-project

        --skip-clear (boolean): Whether transition mode should skip clearing files and Git tags, and amending the last commit, in the template's own repository or one made from it.
            npx ./template.js --skip-clear

        --skip-files (boolean): Whether to skip creating files on disk.
            npx ./template.js --skip-files

        --skip-requests (boolean): Whether to skip sending network requests as specified by templates.
            npx ./template.js --skip-requests

        --skip-scripts (boolean): Whether to skip running local scripts as specified by templates.
            npx ./template.js --skip-scripts

        --version (boolean): Prints package versions.
            npx ./template.js --version
      ",
        ],
        [
          "./template.js options:
      ",
        ],
      ]
    `);
  });

  test('named template with options', () => {
    logHelpText(
      'setup',
      './template.js',
      createTemplate({
        about: { name: 'My Template' },
        options: {
          first: z.number().describe('My first option'),
          second: z.number().describe('My second option'),
        },
        produce: vi.fn(),
      }),
    );

    expect(mockLog.info.mock.calls.map(([message]) => [stripVTControlCharacters(message)]))
      .toMatchInlineSnapshot(`
			[
			  [
			    "Running --help for --mode setup.",
			  ],
			]
		`);
    expect(mockLog.message.mock.calls.map(([message]) => [stripVTControlCharacters(message)]))
      .toMatchInlineSnapshot(`
      [
        [
          "Bingo template options:

        --directory (string): What local directory path to run under
            npx ./template.js --directory my-fancy-project

        --help (boolean): Prints help text.
            npx ./template.js --help

        --mode ("setup" | "transition"): Which mode to run in.
            npx ./template.js --mode setup
            npx ./template.js --mode transition

        --offline (boolean): Whether to run in an "offline" mode that skips network requests.
            npx ./template.js --offline

        --owner (string): What GitHub organization or user the repository will be under.
            npx ./template.js --owner my-org

        --remote (boolean): Whether to create a remote repository on GitHub if one does not already exist.
            npx ./template.js --remote

        --repo-visibility ("public" | "private" | "internal"): Whether a newly created remote repository should be public, private, or internal. Requires --remote.
            npx ./template.js --repo-visibility private

        --repository (string): What the repository will be named.
            npx ./template.js --repository my-fancy-project

        --skip-clear (boolean): Whether transition mode should skip clearing files and Git tags, and amending the last commit, in the template's own repository or one made from it.
            npx ./template.js --skip-clear

        --skip-files (boolean): Whether to skip creating files on disk.
            npx ./template.js --skip-files

        --skip-requests (boolean): Whether to skip sending network requests as specified by templates.
            npx ./template.js --skip-requests

        --skip-scripts (boolean): Whether to skip running local scripts as specified by templates.
            npx ./template.js --skip-scripts

        --version (boolean): Prints package versions.
            npx ./template.js --version
      ",
        ],
        [
          "My Template options:

        --first (number): My first option.
        --second (number): My second option.",
        ],
      ]
    `);
  });
});

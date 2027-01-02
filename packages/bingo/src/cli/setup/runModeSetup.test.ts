import path from 'node:path';
import { styleText } from 'node:util';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createTemplate } from '../../creators/createTemplate.ts';
import type { ClackDisplay } from '../display/createClackDisplay.ts';
import { logRerunSuggestion } from '../loggers/logRerunSuggestion.ts';
import { cliMessages } from '../messages.ts';
import { cliStatuses } from '../status.ts';
import { runModeSetup } from './runModeSetup.ts';

const mockCancel = Symbol('cancel');

const mockLog = {
  error: vi.fn(),
  info: vi.fn(),
  message: vi.fn(),
  warn: vi.fn(),
};

vi.mock('@clack/prompts', () => ({
  isCancel: (value: unknown) => value === mockCancel,
  get log() {
    return mockLog;
  },
}));

const mockSystem = {
  fetchers: {
    octokit: {},
  },
  runner: vi.fn(),
};

vi.mock('../../contexts/createSystemContextWithAuth.js', () => ({
  get createSystemContextWithAuth() {
    return vi.fn().mockResolvedValue(mockSystem);
  },
}));

vi.mock('../loggers/logRerunSuggestion.js');

const mockLogStartText = vi.fn();

vi.mock('../loggers/logStartText', () => ({
  get logStartText() {
    return mockLogStartText;
  },
}));

const mockPrepareOptions = vi.fn();

vi.mock('../../preparation/prepareOptions.js', () => ({
  get prepareOptions() {
    return mockPrepareOptions;
  },
}));

const mockPrepareGitRepository = vi.fn();

vi.mock('../repository/prepareGitRepository.ts', () => ({
  get prepareGitRepository() {
    return mockPrepareGitRepository;
  },
}));

const mockResolveLocalRepository = vi.fn();

vi.mock('../repository/resolveLocalRepository.ts', () => ({
  get resolveLocalRepository() {
    return mockResolveLocalRepository;
  },
}));

const mockPromptForDirectory = vi.fn();

vi.mock('../prompts/promptForDirectory.ts', () => ({
  get promptForDirectory() {
    return mockPromptForDirectory;
  },
}));

const mockPromptForOptionSchemas = vi.fn();

vi.mock('../prompts/promptForOptionSchemas.ts', () => ({
  get promptForOptionSchemas() {
    return mockPromptForOptionSchemas;
  },
}));

const mockRunTemplate = vi.fn();

vi.mock('../../runners/runTemplate.ts', () => ({
  get runTemplate() {
    return mockRunTemplate;
  },
}));

const argv = ['npx', 'bingo-my-app'];

const from = 'create-example';

const rerunCommand = 'npx create-example';

const display: ClackDisplay = {
  dumpItems: vi.fn(),
  logError: vi.fn(),
  item: vi.fn(),
  log: vi.fn(),
  spinner: {
    cancel: vi.fn(),
    clear: vi.fn(),
    error: vi.fn(),
    isCancelled: false,
    message: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  },
};

const template = createTemplate({
  about: { name: 'Test Template' },
  options: {
    value: z.string().optional(),
  },
  produce: vi.fn(),
});

describe(runModeSetup, () => {
  beforeEach(() => {
    process.stdin.isTTY = true;
  });

  it('returns a cancellation status when the directory prompt is cancelled', async () => {
    mockPromptForDirectory.mockResolvedValueOnce(undefined);

    const actual = await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      status: cliStatuses.cancelled,
    });
  });

  it('returns the error when the requested directory cannot be used', async () => {
    const error = new Error('Oh no!');
    mockPromptForDirectory.mockResolvedValueOnce(error);

    const actual = await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({ error, status: cliStatuses.error });
  });

  it('returns the error when options are missing after preparing them', async () => {
    const error = new Error('Oh no!');
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPrepareOptions.mockResolvedValueOnce({});
    mockPromptForOptionSchemas.mockResolvedValueOnce(error);

    const actual = await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({ error, status: cliStatuses.error });
  });

  it.each([
    ['a missing directory', undefined, undefined, '--directory'],
    ['an empty directory', '', undefined, '--directory'],
    ['a missing directory with prepare()', undefined, () => ({}), '--directory', ['name']],
    ['a missing directory and option', undefined, undefined, '--name, --directory', ['name']],
    [
      'a missing directory that is also an option',
      undefined,
      undefined,
      '--directory',
      ['directory', 'repository'],
    ],
    [
      'a missing option',
      'test-directory',
      undefined,
      '--name',
      ['directory', 'name', 'repository'],
    ],
  ])(
    'returns an error before creating a directory when there is no terminal and %s',
    async (_, directory, prepare, flags, required: string[] = []) => {
      process.stdin.isTTY = false;
      mockPromptForDirectory.mockClear();

      const actual = await runModeSetup({
        argv,
        directory,
        display,
        from,
        rerunCommand,
        template: createTemplate({
          options: Object.fromEntries(required.map((key) => [key, z.string()])),
          prepare,
          produce: vi.fn(),
        }),
      });

      expect(actual).toEqual({
        error: expect.objectContaining({
          message: expect.stringContaining(`Missing required options: ${flags}.`),
        }),
        status: cliStatuses.error,
      });
      expect(mockPromptForDirectory).not.toHaveBeenCalled();
    },
  );

  it('does not return an error when there is no terminal and flags provide every required option', async () => {
    process.stdin.isTTY = false;
    mockPromptForDirectory.mockResolvedValueOnce(undefined);

    const actual = await runModeSetup({
      argv: [...argv, '--name', 'abc'],
      directory: 'test-directory',
      display,
      from,
      rerunCommand,
      template: createTemplate({
        options: { name: z.string() },
        produce: vi.fn(),
      }),
    });

    expect(actual).toEqual({ status: cliStatuses.cancelled });
  });

  it('prepares options before checking for missing ones when there is no terminal and the template has a prepare()', async () => {
    process.stdin.isTTY = false;
    mockPrepareOptions.mockClear();
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPrepareOptions.mockResolvedValueOnce({ name: 'inferred' });
    mockPromptForOptionSchemas.mockResolvedValueOnce({ cancelled: true, prompted: {} });

    await runModeSetup({
      argv,
      directory: 'test-directory',
      display,
      from,
      rerunCommand,
      template: createTemplate({
        options: { name: z.string() },
        prepare: () => ({ name: 'inferred' }),
        produce: vi.fn(),
      }),
    });

    expect(mockPrepareOptions).toHaveBeenCalled();
  });

  it('returns an error status when preparing options results in an error', async () => {
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPrepareOptions.mockResolvedValueOnce(new Error('Oh no!'));

    const actual = await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      status: cliStatuses.error,
    });
  });

  it('returns an error status before prompting when a flag value is invalid', async () => {
    mockPromptForDirectory.mockClear();

    const actual = await runModeSetup({
      argv: [...argv, '--port', 'abc'],
      display,
      from,
      rerunCommand,
      template: createTemplate({
        options: { port: z.number() },
        produce: vi.fn(),
      }),
    });

    expect(actual).toEqual({
      error: expect.objectContaining({
        message: expect.stringContaining('--port'),
      }),
      status: cliStatuses.error,
    });
    expect(mockPromptForDirectory).not.toHaveBeenCalled();
    expect(mockRunTemplate).not.toHaveBeenCalled();
  });

  it('passes flags to prepareOptions before transforms, and only its results on to the template', async () => {
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPrepareOptions.mockResolvedValueOnce({ title: 3 });
    mockPromptForOptionSchemas.mockResolvedValueOnce({ cancelled: true, prompted: {} });

    await runModeSetup({
      argv: [...argv, '--dropped', 'abc', '--owner', 'me', '--title', 'abc'],
      display,
      from,
      rerunCommand,
      template: createTemplate({
        options: {
          dropped: z.string().transform(() => undefined),
          title: z.string().transform((title) => title.length),
        },
        produce: vi.fn(),
      }),
    });

    expect(mockPrepareOptions).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({
        existing: { directory: 'test-directory', dropped: 'abc', title: 'abc' },
      }),
    );
    expect(mockPromptForOptionSchemas).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({
        existing: {
          directory: 'test-directory',
          owner: 'me',
          repository: 'test-directory',
          title: 3,
        },
        provided: { dropped: 'abc', title: 'abc' },
      }),
    );
  });

  it('passes only template flags to prepareOptions', async () => {
    mockPrepareOptions.mockClear();
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPrepareOptions.mockResolvedValueOnce({});
    mockPromptForOptionSchemas.mockResolvedValueOnce({ cancelled: true, prompted: {} });

    await runModeSetup({
      argv: [...argv, '--owner', 'abc', '--port', '3000'],
      display,
      from,
      rerunCommand,
      template: createTemplate({
        options: { port: z.number() },
        produce: vi.fn(),
      }),
    });

    expect(mockPrepareOptions).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ existing: { directory: 'test-directory', port: 3000 } }),
    );
  });

  it.each([
    ['.', path.basename(process.cwd())],
    ['test-directory', 'test-directory'],
    ['nested/test-directory', 'test-directory'],
    [path.resolve('test-directory'), 'test-directory'],
  ])('defaults the repository to the name of the directory %s', async (directory, repository) => {
    mockPromptForDirectory.mockResolvedValueOnce(directory);
    mockPrepareOptions.mockResolvedValueOnce({});
    mockPromptForOptionSchemas.mockResolvedValueOnce({ cancelled: true, prompted: {} });

    await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(mockPromptForOptionSchemas).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ existing: { directory, repository } }),
    );
  });

  it('returns an error status when an owner flag has no value', async () => {
    const actual = await runModeSetup({
      argv: [...argv, '--owner'],
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      error: new Error('--owner needs a value.'),
      status: cliStatuses.error,
    });
  });

  it('returns a cancellation status when prompting for options is cancelled', async () => {
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: true,
      prompted: {},
    });

    const actual = await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      status: cliStatuses.cancelled,
    });
  });

  it('preserves private remote options in rerun suggestions', async () => {
    vi.mocked(logRerunSuggestion).mockClear();
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPrepareOptions.mockResolvedValueOnce(new Error('Oh no!'));

    await runModeSetup({
      argv,
      display,
      from,
      remote: true,
      repoVisibility: 'private',
      rerunCommand,
      template,
    });

    expect(logRerunSuggestion).toHaveBeenCalledWith(rerunCommand, {
      remote: true,
      'repo-visibility': 'private',
    });
  });

  it('uses the directory as the repository name when its option was transformed to undefined', async () => {
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: false,
      completed: { owner: 'me', repository: undefined },
      prompted: {},
    });
    mockResolveLocalRepository.mockResolvedValueOnce({ remote: new Error('Oh no!') });

    await runModeSetup({ argv, display, from, rerunCommand, template });

    expect(mockResolveLocalRepository).toHaveBeenLastCalledWith(
      display,
      { owner: 'me', repository: 'test-directory' },
      expect.anything(),
      mockSystem,
      template,
    );
  });

  it('returns the error when resolving a remote repository results in an error', async () => {
    const remote = new Error('Remote error.');

    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: false,
      prompted: {},
    });
    mockResolveLocalRepository.mockResolvedValueOnce({ remote });

    const actual = await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({ status: cliStatuses.error });
  });

  it('returns the error when creating a remote repository results in an error', async () => {
    const remoteText = 'To create remote.';

    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: false,
      prompted: {},
    });
    mockResolveLocalRepository.mockResolvedValueOnce({
      message: {
        level: 'message',
        text: remoteText,
      },
      remote: { owner: 'user', repository: 'repo' },
    });
    mockRunTemplate.mockResolvedValueOnce(new Error('Creation error.'));

    const actual = await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(mockLog.message).toHaveBeenCalledWith(remoteText);
    expect(actual).toEqual({
      outro: cliMessages.leaving,
      status: cliStatuses.error,
    });
  });

  it('skips requests in runTemplate when skips.requests is true and there is a remote', async () => {
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: false,
      prompted: {},
    });
    mockResolveLocalRepository.mockResolvedValueOnce({
      remote: { owner: 'user', repository: 'repo' },
    });
    mockRunTemplate.mockResolvedValueOnce({ creation: {} });

    await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      skips: { requests: true },
      template,
    });

    expect(mockRunTemplate).toHaveBeenCalledWith(
      template,
      expect.objectContaining({
        skips: {
          requests: true,
        },
      }),
    );
  });

  it('skips requests in runTemplate when skips.requests is false and there is no remote', async () => {
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: false,
      prompted: {},
    });
    mockResolveLocalRepository.mockResolvedValueOnce({});
    mockRunTemplate.mockResolvedValueOnce({ creation: {} });

    await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(mockRunTemplate).toHaveBeenCalledWith(
      template,
      expect.objectContaining({
        skips: {
          requests: true,
        },
      }),
    );
  });

  it('suggests rerunning with --remote using the rerun command when there is no remote', async () => {
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: false,
      prompted: {},
    });
    mockResolveLocalRepository.mockResolvedValueOnce({});
    mockRunTemplate.mockResolvedValueOnce({ creation: {} });

    await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(mockLog.info).toHaveBeenCalledWith(expect.stringContaining(`${rerunCommand} --remote`));
  });

  it('calls prepareGitRepository when the repository type is None', async () => {
    const remote = { owner: 'user', repository: 'repo' };
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: false,
      prompted: {},
    });
    mockResolveLocalRepository.mockResolvedValueOnce({
      remote,
      repositoryType: 'none',
    });
    mockRunTemplate.mockResolvedValueOnce({ creation: {} });

    await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(mockPrepareGitRepository).toHaveBeenCalledWith(remote, mockSystem.runner);
  });

  it('skips calling prepareGitRepository when the repository type is Subdirectory', async () => {
    const remote = { owner: 'user', repository: 'repo' };
    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: false,
      prompted: {},
    });
    mockResolveLocalRepository.mockResolvedValueOnce({
      remote,
      repositoryType: 'subdirectory',
    });
    mockRunTemplate.mockResolvedValueOnce({ creation: {} });

    await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(mockPrepareGitRepository).not.toHaveBeenCalled();
  });

  it('reports the error when prepareGitRepository rejects', async () => {
    const preparationError = new Error('Preparation error.');

    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: false,
      prompted: {},
    });
    mockResolveLocalRepository.mockResolvedValueOnce({
      remote: { owner: 'user', repository: 'repo' },
      repositoryType: 'none',
    });
    mockRunTemplate.mockResolvedValueOnce({ creation: {} });
    mockPrepareGitRepository.mockRejectedValueOnce(preparationError);

    const actual = await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      outro: cliMessages.leaving,
      status: cliStatuses.error,
    });
  });

  it('reports the error when prepareGitRepository resolves with an error', async () => {
    const preparationError = new Error('Push failed.');

    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: false,
      prompted: {},
    });
    mockResolveLocalRepository.mockResolvedValueOnce({
      remote: { owner: 'user', repository: 'repo' },
      repositoryType: 'none',
    });
    mockRunTemplate.mockResolvedValueOnce({ creation: {} });
    mockPrepareGitRepository.mockResolvedValueOnce(preparationError);

    const actual = await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      outro: cliMessages.leaving,
      status: cliStatuses.error,
    });
    expect(display.logError).toHaveBeenCalledWith(preparationError);
  });

  it('logs a success outro and suggestions when everything succeeds', async () => {
    const suggestions = ['Suggestion.'];

    mockPromptForDirectory.mockResolvedValueOnce('test-directory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: false,
      prompted: {},
    });
    mockResolveLocalRepository.mockResolvedValueOnce({});
    mockRunTemplate.mockResolvedValueOnce({ creation: {}, suggestions });

    const actual = await runModeSetup({
      argv,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      outro: `Thanks for using ${styleText(['bgGreenBright', 'black'], from)}! 💝`,
      status: cliStatuses.success,
      suggestions,
    });
  });
});

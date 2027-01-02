import path from 'node:path';

import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createTemplate } from '../../creators/createTemplate.ts';
import type { ClackDisplay } from '../display/createClackDisplay.ts';
import { cliMessages } from '../messages.ts';
import { cliStatuses } from '../status.ts';
import { runModeTransition } from './runModeTransition.ts';

const mockLog = {
  error: vi.fn(),
  message: vi.fn(),
};

const mockCancel = Symbol('cancel');

vi.mock('@clack/prompts', () => ({
  isCancel: (value: unknown) => value === mockCancel,
  get log() {
    return mockLog;
  },
  spinner: vi.fn(),
}));

vi.mock('bingo-fs');

const mockPrepareOptions = vi.fn();

vi.mock('../../preparation/prepareOptions.js', () => ({
  get prepareOptions() {
    return mockPrepareOptions;
  },
}));

const mockResolveLocalRepository = vi.fn();

vi.mock('../repository/resolveLocalRepository.js', () => ({
  get resolveLocalRepository() {
    return mockResolveLocalRepository;
  },
}));

const mockRunTemplate = vi.fn().mockResolvedValue({});

vi.mock('../../runners/runTemplate.js', () => ({
  get runTemplate() {
    return mockRunTemplate;
  },
}));

const mockSystem = {
  runner: vi.fn(),
};

vi.mock('../../contexts/createSystemContextWithAuth.js', () => ({
  get createSystemContextWithAuth() {
    return vi.fn().mockResolvedValue(mockSystem);
  },
}));

const mockPromptForOptionSchemas = vi.fn();

vi.mock('../prompts/promptForOptionSchemas.js', () => ({
  get promptForOptionSchemas() {
    return mockPromptForOptionSchemas;
  },
}));

const mockGetGitRepositoryType = vi.fn();

vi.mock('../getGitRepositoryType.js', () => ({
  get getGitRepositoryType() {
    return mockGetGitRepositoryType;
  },
}));

const mockLogRerunSuggestion = vi.fn();

vi.mock('../loggers/logRerunSuggestion.js', () => ({
  get logRerunSuggestion() {
    return mockLogRerunSuggestion;
  },
}));

const mockLogStartText = vi.fn();

vi.mock('../loggers/logStartText', () => ({
  get logStartText() {
    return mockLogStartText;
  },
}));

const mockClearLocalGitTags = vi.fn();

vi.mock('../repository/clearLocalGitTags.js', () => ({
  get clearLocalGitTags() {
    return mockClearLocalGitTags;
  },
}));

const mockCreateInitialCommit = vi.fn();

vi.mock('../repository/createInitialCommit.js', () => ({
  get createInitialCommit() {
    return mockCreateInitialCommit;
  },
}));

const mockCheckUncommittedChanges = vi.fn();

vi.mock('../repository/checkUncommittedChanges.js', () => ({
  get checkUncommittedChanges() {
    return mockCheckUncommittedChanges;
  },
}));

const mockListIgnoredFiles = vi.fn().mockResolvedValue([]);

vi.mock('../repository/listIgnoredFiles.js', () => ({
  get listIgnoredFiles() {
    return mockListIgnoredFiles;
  },
}));

const mockClearTemplateFiles = vi.fn();

vi.mock('./clearTemplateFiles.js', () => ({
  get clearTemplateFiles() {
    return mockClearTemplateFiles;
  },
}));

const mockGetForkedRepositoryLocator = vi.fn();

vi.mock('./getForkedRepositoryLocator.js', () => ({
  get getForkedRepositoryLocator() {
    return mockGetForkedRepositoryLocator;
  },
}));

const mockReadConfigSettings = vi.fn();

vi.mock('./readConfigSettings.js', () => ({
  get readConfigSettings() {
    return mockReadConfigSettings;
  },
}));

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

const templateWithRepository = createTemplate({
  about: { name: 'Test Template', repository: { owner: 'a', repository: 'b' } },
  options: {
    value: z.string().optional(),
  },
  produce: vi.fn(),
});

const argv = ['npx', 'bingo-my-app'];

const from = 'create-example';

const rerunCommand = 'npx create-example';

const promptedOptions = {
  abc: 'def',
};

describe(runModeTransition, () => {
  it('reads the config file without adding the directory to its path when a directory is provided', async () => {
    const configFile = path.join('app', 'example.config.ts');
    mockReadConfigSettings.mockResolvedValueOnce(new Error('Oh no!'));

    await runModeTransition({
      argv,
      configFile,
      directory: 'app',
      display,
      from,
      rerunCommand,
      template,
    });

    expect(mockReadConfigSettings).toHaveBeenCalledExactlyOnceWith(configFile, template);
  });

  it('returns the error when readConfigSettings resolves an error', async () => {
    const error = new Error('Oh no!');
    mockReadConfigSettings.mockResolvedValueOnce(error);

    const actual = await runModeTransition({
      argv,
      configFile: 'example.config.ts',
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      error,
      status: cliStatuses.error,
    });
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, {});
  });

  it('returns the error when prepareOptions throws an error', async () => {
    const error = new Error('Oh no!');
    mockPrepareOptions.mockRejectedValueOnce(error);

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({ status: cliStatuses.error });
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, {});
  });

  it('returns the cancellation when promptForOptions is cancelled', async () => {
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: true,
      prompted: promptedOptions,
    });

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      status: cliStatuses.cancelled,
    });
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, promptedOptions);
  });

  it('returns the error when resolveLocalRepository resolves with an error', async () => {
    const remote = new Error('Remote error.');

    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockResolveLocalRepository.mockResolvedValueOnce({ remote });

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({ status: cliStatuses.error });
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, promptedOptions);
  });

  it('returns the error when runTemplate resolves with an error', async () => {
    const error = new Error('Oh no!');

    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockRunTemplate.mockRejectedValueOnce(error);
    mockResolveLocalRepository.mockResolvedValueOnce({});

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      outro: cliMessages.leaving,
      status: cliStatuses.error,
    });
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, promptedOptions);
  });

  it("doesn't clear the existing repository when readConfigSettings resolves an error and a forked repository locator is available", async () => {
    const error = new Error('Oh no!');
    mockGetForkedRepositoryLocator.mockResolvedValueOnce('a/b');
    mockReadConfigSettings.mockResolvedValueOnce(error);

    const actual = await runModeTransition({
      argv,
      configFile: 'example.config.ts',
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      error,
      status: cliStatuses.error,
    });
    expect(mockCheckUncommittedChanges).not.toHaveBeenCalled();
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
    expect(mockClearLocalGitTags).not.toHaveBeenCalled();
  });

  it('returns an error without clearing the existing repository when a flag value is invalid', async () => {
    mockGetForkedRepositoryLocator.mockResolvedValueOnce('a/b');

    const actual = await runModeTransition({
      argv: [...argv, '--kind=unknown'],
      configFile: 'example.config.ts',
      display,
      from,
      rerunCommand,
      template: createTemplate({
        about: { name: 'Test Template', repository: { owner: 'a', repository: 'b' } },
        options: { kind: z.enum(['library', 'web']) },
        produce: vi.fn(),
      }),
    });

    expect(actual).toEqual({
      error: expect.objectContaining({
        message: expect.stringContaining('--kind'),
      }),
      status: cliStatuses.error,
    });
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
    expect(mockRunTemplate).not.toHaveBeenCalled();
  });

  it('passes parsed enum and number flags on to the template', async () => {
    mockPromptForOptionSchemas.mockResolvedValueOnce({ cancelled: true, prompted: {} });

    await runModeTransition({
      argv: [...argv, '--kind', 'web', '--port', '3000'],
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template: createTemplate({
        options: { kind: z.enum(['library', 'web']), port: z.number() },
        produce: vi.fn(),
      }),
    });

    expect(mockPromptForOptionSchemas).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ existing: expect.objectContaining({ kind: 'web', port: 3000 }) }),
    );
  });

  it('returns an error without clearing the existing repository when it has uncommitted changes and a forked repository locator is available', async () => {
    mockGetForkedRepositoryLocator.mockResolvedValueOnce('a/b');
    mockGetGitRepositoryType.mockResolvedValueOnce('root');
    mockCheckUncommittedChanges.mockResolvedValueOnce('changes');

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      error: new Error(
        'Transitioning a repository cloned from a/b clears all of its files, but this one has uncommitted changes. Commit or stash them, then re-run. Or, use --skip-clear to update it in place.',
      ),
      status: cliStatuses.error,
    });
    expect(mockCheckUncommittedChanges).toHaveBeenCalledWith(mockSystem.runner);
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
    expect(mockClearLocalGitTags).not.toHaveBeenCalled();
    expect(mockPrepareOptions).not.toHaveBeenCalled();
    expect(mockPromptForOptionSchemas).not.toHaveBeenCalled();
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, {});
  });

  it("returns an error without clearing the existing repository when uncommitted changes can't be determined and a forked repository locator is available", async () => {
    mockGetForkedRepositoryLocator.mockResolvedValueOnce('a/b');
    mockGetGitRepositoryType.mockResolvedValueOnce('root');
    mockCheckUncommittedChanges.mockResolvedValueOnce('unknown');

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      error: new Error(
        "Transitioning a repository cloned from a/b clears all of its files, but it couldn't be determined whether this one has uncommitted changes. Make sure git is installed and this is a git repository, then re-run.",
      ),
      status: cliStatuses.error,
    });
    expect(mockCheckUncommittedChanges).toHaveBeenCalledWith(mockSystem.runner);
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
    expect(mockClearLocalGitTags).not.toHaveBeenCalled();
    expect(mockPrepareOptions).not.toHaveBeenCalled();
    expect(mockPromptForOptionSchemas).not.toHaveBeenCalled();
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, {});
  });

  it('returns an error listing ignored files without clearing the existing repository when a forked repository locator is available', async () => {
    mockGetForkedRepositoryLocator.mockResolvedValueOnce('a/b');
    mockGetGitRepositoryType.mockResolvedValueOnce('root');
    mockCheckUncommittedChanges.mockResolvedValueOnce('clean');
    mockListIgnoredFiles.mockResolvedValueOnce(['.env', 'my file.txt']);

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      error: new Error(
        'Transitioning a repository cloned from a/b clears all of its files, but this one has files ignored by Git that would be deleted:\n- .env\n- my file.txt\nMove or delete them, then re-run. Or, use --skip-clear to update it in place.',
      ),
      status: cliStatuses.error,
    });
    expect(mockListIgnoredFiles).toHaveBeenCalledWith(mockSystem.runner);
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
    expect(mockClearLocalGitTags).not.toHaveBeenCalled();
    expect(mockPrepareOptions).not.toHaveBeenCalled();
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, {});
  });

  it('truncates a long list of ignored files', async () => {
    mockGetForkedRepositoryLocator.mockResolvedValueOnce('a/b');
    mockGetGitRepositoryType.mockResolvedValueOnce('root');
    mockCheckUncommittedChanges.mockResolvedValueOnce('clean');
    mockListIgnoredFiles.mockResolvedValueOnce(
      Array.from({ length: 12 }, (_, i) => `file-${String(i)}`),
    );

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      error: new Error(
        `Transitioning a repository cloned from a/b clears all of its files, but this one has files ignored by Git that would be deleted:\n${Array.from({ length: 10 }, (_, i) => `- file-${String(i)}`).join('\n')}\n- ...and 2 more\nMove or delete them, then re-run. Or, use --skip-clear to update it in place.`,
      ),
      status: cliStatuses.error,
    });
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
  });

  it('lists exactly the maximum number of ignored files without a truncation line', async () => {
    mockGetForkedRepositoryLocator.mockResolvedValueOnce('a/b');
    mockGetGitRepositoryType.mockResolvedValueOnce('root');
    mockCheckUncommittedChanges.mockResolvedValueOnce('clean');
    mockListIgnoredFiles.mockResolvedValueOnce(
      Array.from({ length: 10 }, (_, i) => `file-${String(i)}`),
    );

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      error: new Error(
        `Transitioning a repository cloned from a/b clears all of its files, but this one has files ignored by Git that would be deleted:\n${Array.from({ length: 10 }, (_, i) => `- file-${String(i)}`).join('\n')}\nMove or delete them, then re-run. Or, use --skip-clear to update it in place.`,
      ),
      status: cliStatuses.error,
    });
  });

  it("returns an error without clearing the existing repository when ignored files can't be determined", async () => {
    mockGetForkedRepositoryLocator.mockResolvedValueOnce('a/b');
    mockGetGitRepositoryType.mockResolvedValueOnce('root');
    mockCheckUncommittedChanges.mockResolvedValueOnce('clean');
    mockListIgnoredFiles.mockResolvedValueOnce(undefined);

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      error: new Error(
        "Transitioning a repository cloned from a/b clears all of its files, but it couldn't be determined whether this one has files ignored by Git. Make sure git is installed and this is a git repository, then re-run.",
      ),
      status: cliStatuses.error,
    });
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
  });

  it("returns an error without clearing the existing repository when a forked repository locator is available and it isn't a Git repository", async () => {
    mockGetForkedRepositoryLocator.mockResolvedValueOnce('a/b');
    mockGetGitRepositoryType.mockResolvedValueOnce('none');

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      error: expect.objectContaining({
        message: expect.stringContaining('Make sure git is installed and this is a git repository'),
      }),
      status: cliStatuses.error,
    });
    expect(mockCheckUncommittedChanges).not.toHaveBeenCalled();
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
    expect(mockClearLocalGitTags).not.toHaveBeenCalled();
    expect(mockRunTemplate).not.toHaveBeenCalled();
  });

  it('updates in place when a forked repository locator is available in a subdirectory of a Git repository', async () => {
    mockGetForkedRepositoryLocator.mockResolvedValueOnce('a/b');
    mockGetGitRepositoryType.mockResolvedValueOnce('subdirectory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockResolveLocalRepository.mockResolvedValueOnce({});

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      outro: cliMessages.done,
      status: cliStatuses.success,
    });
    expect(mockGetGitRepositoryType).toHaveBeenCalledWith(mockSystem.runner);
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
    expect(mockClearLocalGitTags).not.toHaveBeenCalled();
    expect(mockRunTemplate).toHaveBeenCalled();
    expect(mockCreateInitialCommit).not.toHaveBeenCalled();
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, promptedOptions);
  });

  it('suggests the same directory and mode again when a directory is provided and promptForOptions is cancelled', async () => {
    mockGetForkedRepositoryLocator.mockResolvedValueOnce('a/b');
    mockGetGitRepositoryType.mockResolvedValueOnce('subdirectory');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: true,
      prompted: promptedOptions,
    });

    await runModeTransition({
      argv,
      configFile: undefined,
      directory: 'packages/web',
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(mockLogRerunSuggestion).toHaveBeenCalledExactlyOnceWith(rerunCommand, {
      ...promptedOptions,
      directory: 'packages/web',
      mode: 'transition',
    });
  });

  it('suggests the same directory and mode again when they are in argv and readConfigSettings resolves an error', async () => {
    mockReadConfigSettings.mockResolvedValueOnce(new Error('Oh no!'));

    await runModeTransition({
      argv: ['--directory', 'packages/web', '--mode', 'transition'],
      configFile: 'example.config.ts',
      directory: 'packages/web',
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(mockLogRerunSuggestion).toHaveBeenCalledExactlyOnceWith(rerunCommand, {
      directory: 'packages/web',
      mode: 'transition',
    });
  });

  it('updates in place and suggests --skip-clear again when skipClear is true', async () => {
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockResolveLocalRepository.mockResolvedValueOnce({});

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      skipClear: true,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      outro: cliMessages.done,
      status: cliStatuses.success,
    });
    expect(mockGetForkedRepositoryLocator).not.toHaveBeenCalled();
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
    expect(mockClearLocalGitTags).not.toHaveBeenCalled();
    expect(mockRunTemplate).toHaveBeenCalled();
    expect(mockCreateInitialCommit).not.toHaveBeenCalled();
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, {
      ...promptedOptions,
      'skip-clear': true,
    });
  });

  it("doesn't suggest only --skip-clear when skipClear is true and nothing was prompted for", async () => {
    mockPromptForOptionSchemas.mockResolvedValueOnce({ prompted: {} });
    mockResolveLocalRepository.mockResolvedValueOnce({});

    await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      skipClear: true,
      template: templateWithRepository,
    });

    expect(mockLogRerunSuggestion).toHaveBeenCalledExactlyOnceWith(rerunCommand, {});
  });

  it('suggests --skip-clear again when skipClear is true and readConfigSettings resolves an error', async () => {
    mockReadConfigSettings.mockResolvedValueOnce(new Error('Oh no!'));

    await runModeTransition({
      argv,
      configFile: 'example.config.ts',
      display,
      from,
      rerunCommand,
      skipClear: true,
      template: templateWithRepository,
    });

    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, { 'skip-clear': true });
  });

  it('suggests --skip-clear again when skipClear is true and promptForOptions is cancelled', async () => {
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      cancelled: true,
      prompted: promptedOptions,
    });

    await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      skipClear: true,
      template: templateWithRepository,
    });

    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, {
      ...promptedOptions,
      'skip-clear': true,
    });
  });

  it('suggests --skip-clear again when skipClear is true and resolveLocalRepository resolves with an error', async () => {
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockResolveLocalRepository.mockResolvedValueOnce({ remote: new Error('Remote error.') });

    await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      skipClear: true,
      template: templateWithRepository,
    });

    expect(mockLogRerunSuggestion).toHaveBeenCalledExactlyOnceWith(rerunCommand, {
      ...promptedOptions,
      'skip-clear': true,
    });
  });

  it('suggests --skip-clear again when skipClear is true and runTemplate resolves with an error', async () => {
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockResolveLocalRepository.mockResolvedValueOnce({});
    mockRunTemplate.mockRejectedValueOnce(new Error('Oh no!'));

    await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      skipClear: true,
      template: templateWithRepository,
    });

    expect(mockLogRerunSuggestion).toHaveBeenCalledExactlyOnceWith(rerunCommand, {
      ...promptedOptions,
      'skip-clear': true,
    });
  });

  it("doesn't clear the existing repository when the template does not have a repository locator", async () => {
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockResolveLocalRepository.mockResolvedValueOnce({});

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      outro: cliMessages.done,
      status: cliStatuses.success,
    });
    expect(mockCheckUncommittedChanges).not.toHaveBeenCalled();
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
    expect(mockClearLocalGitTags).not.toHaveBeenCalled();
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, promptedOptions);
  });

  it('returns suggestions from the creation when everything succeeds', async () => {
    const suggestions = ['Suggestion.'];

    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockResolveLocalRepository.mockResolvedValueOnce({});
    mockRunTemplate.mockResolvedValueOnce({ creation: {}, suggestions });

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template,
    });

    expect(actual).toEqual({
      outro: cliMessages.done,
      status: cliStatuses.success,
      suggestions,
    });
  });

  it('returns an error without running later steps when clearing the existing repository fails', async () => {
    mockGetGitRepositoryType.mockResolvedValueOnce('root');
    mockCheckUncommittedChanges.mockResolvedValueOnce('clean');
    mockGetForkedRepositoryLocator.mockResolvedValueOnce({
      owner: '',
      repository: '',
    });
    mockClearTemplateFiles.mockRejectedValueOnce(new Error('Oh no!'));

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({ status: cliStatuses.error });
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, {});
    expect(mockClearLocalGitTags).not.toHaveBeenCalled();
    expect(mockPrepareOptions).not.toHaveBeenCalled();
    expect(mockRunTemplate).not.toHaveBeenCalled();
    expect(mockCreateInitialCommit).not.toHaveBeenCalled();
    expect(display.logError).toHaveBeenCalledExactlyOnceWith(new Error('Oh no!'));
  });

  it('clears the existing repository online when a forked repository locator is available and offline is falsy', async () => {
    mockGetGitRepositoryType.mockResolvedValueOnce('root');
    mockCheckUncommittedChanges.mockResolvedValueOnce('clean');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockGetForkedRepositoryLocator.mockResolvedValueOnce({
      owner: '',
      repository: '',
    });
    mockResolveLocalRepository.mockResolvedValueOnce({});

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      outro: cliMessages.new,
      status: cliStatuses.success,
    });
    expect(mockLogStartText).toHaveBeenCalledWith('transition', false);
    expect(mockClearTemplateFiles).toHaveBeenCalled();
    expect(mockClearLocalGitTags).toHaveBeenCalled();
    expect(mockCreateInitialCommit).toHaveBeenCalledWith(mockSystem.runner, {
      amend: true,
      push: true,
    });
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, promptedOptions);
  });

  it('clears the existing repository online when a remote is true, a locator exists, and offline is falsy', async () => {
    mockGetGitRepositoryType.mockResolvedValueOnce('root');
    mockCheckUncommittedChanges.mockResolvedValueOnce('clean');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockGetForkedRepositoryLocator.mockResolvedValueOnce({
      owner: '',
      repository: '',
    });
    mockResolveLocalRepository.mockResolvedValueOnce({});

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      remote: true,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      outro: cliMessages.new,
      status: cliStatuses.success,
    });
    expect(mockLogStartText).toHaveBeenCalledWith('transition', false);
    expect(mockClearTemplateFiles).toHaveBeenCalled();
    expect(mockClearLocalGitTags).toHaveBeenCalled();
    expect(mockCreateInitialCommit).toHaveBeenCalledWith(mockSystem.runner, {
      amend: true,
      push: true,
    });
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, promptedOptions);
  });

  it('clears the existing repository online when a remote is true, a locator does not exist, and offline is falsy', async () => {
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockGetForkedRepositoryLocator.mockResolvedValueOnce(undefined);
    mockResolveLocalRepository.mockResolvedValueOnce({});

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      remote: true,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      outro: cliMessages.done,
      status: cliStatuses.success,
    });
    expect(mockLogStartText).toHaveBeenCalledWith('transition', false);
    expect(mockClearTemplateFiles).not.toHaveBeenCalled();
    expect(mockClearLocalGitTags).not.toHaveBeenCalled();
    expect(mockCreateInitialCommit).toHaveBeenCalledWith(mockSystem.runner, {
      amend: true,
      push: true,
    });
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, promptedOptions);
  });

  it('clears the existing repository offline when a forked repository locator is available and offline is true', async () => {
    mockGetGitRepositoryType.mockResolvedValueOnce('root');
    mockCheckUncommittedChanges.mockResolvedValueOnce('clean');
    mockPromptForOptionSchemas.mockResolvedValueOnce({
      prompted: promptedOptions,
    });
    mockGetForkedRepositoryLocator.mockResolvedValueOnce({
      owner: '',
      repository: '',
    });
    mockResolveLocalRepository.mockResolvedValueOnce({
      remote: { owner: 'user', repository: 'repo' },
    });

    const actual = await runModeTransition({
      argv,
      configFile: undefined,
      display,
      from,
      offline: true,
      rerunCommand,
      template: templateWithRepository,
    });

    expect(actual).toEqual({
      outro: cliMessages.new,
      status: cliStatuses.success,
    });
    expect(mockLogStartText).toHaveBeenCalledWith('transition', true);
    expect(mockClearTemplateFiles).toHaveBeenCalled();
    expect(mockClearLocalGitTags).toHaveBeenCalled();
    expect(mockCreateInitialCommit).toHaveBeenCalledWith(mockSystem.runner, {
      amend: true,
      push: false,
    });
    expect(mockLogRerunSuggestion).toHaveBeenCalledWith(rerunCommand, promptedOptions);
  });
});

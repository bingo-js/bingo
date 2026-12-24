import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import type { SystemContextSettings } from '../../contexts/createSystemContext.ts';
import { createTemplate } from '../../creators/createTemplate.ts';
import type { ClackDisplay } from '../display/createClackDisplay.ts';
import { cliStatuses } from '../status.ts';
import { runModeTransition } from './runModeTransition.ts';

vi.mock('@clack/prompts', () => ({
  isCancel: () => false,
  log: { info: vi.fn(), step: vi.fn(), warn: vi.fn() },
  spinner: vi.fn(),
}));

vi.mock('../loggers/logRerunSuggestion.js', () => ({ logRerunSuggestion: vi.fn() }));
vi.mock('../loggers/logStartText.js', () => ({ logStartText: vi.fn() }));
vi.mock('../remotes/hasAccessToOwner.js', () => ({ hasAccessToOwner: () => true }));

vi.mock('../../contexts/createSystemContextWithAuth.js', async () => {
  const { createSystemContext } = await import('../../contexts/createSystemContext.ts');

  return {
    createSystemContextWithAuth: (settings: SystemContextSettings) =>
      createSystemContext({ ...settings, fetchers: { fetch, octokit: {} as never } }),
  };
});

const mockNewGitHubRepository = vi.fn();

vi.mock('new-github-repository', () => ({
  get newGitHubRepository() {
    return mockNewGitHubRepository;
  },
}));

const logError = vi.fn();

const display = {
  dumpItems: vi.fn(),
  item: vi.fn(),
  log: vi.fn(),
  logError,
  spinner: { cancel: vi.fn(), start: vi.fn(), stop: vi.fn() },
} as unknown as ClackDisplay;

const template = createTemplate({
  about: { repository: { owner: 'template-owner', repository: 'template-repository' } },
  options: { owner: z.string(), repository: z.string() },
  produce: () => ({ files: { 'README.md': 'From the template' } }),
});

const templatePackage = JSON.stringify({
  name: 'template-repository',
  repository: { type: 'git', url: 'git+https://github.com/template-owner/template-repository.git' },
});

const message = 'feat: initialized repo ✨';

const gitHubCommitter = {
  GIT_COMMITTER_EMAIL: 'noreply@github.com',
  GIT_COMMITTER_NAME: 'GitHub',
};

describe('runModeTransition with real Git repositories', { timeout: 30_000 }, () => {
  let root: string;
  let local: string;
  let remote: string;

  const git = (cwd: string, args: string[], env: Record<string, string> = {}) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, ...env },
      stdio: 'pipe',
    }).trim();

  const commit = async (
    cwd: string,
    files: Record<string, string>,
    text: string,
    env?: Record<string, string>,
  ) => {
    for (const [file, content] of Object.entries(files)) {
      await fs.writeFile(path.join(cwd, file), content);
    }
    git(cwd, ['add', '-A']);
    git(cwd, ['commit', '--message', text], env);
    return git(cwd, ['rev-parse', 'HEAD']);
  };

  const getMessages = (cwd: string) => git(cwd, ['log', '--format=%s', 'main']).split('\n');

  /** Stands in for GitHub creating a repository from the template. */
  const createRemoteFromTemplate = async () => {
    const seed = path.join(root, 'seed');
    git(root, ['init', '--bare', remote]);
    git(root, ['clone', remote, seed]);
    return await commit(
      seed,
      { 'package.json': templatePackage },
      'Initial commit',
      gitHubCommitter,
    );
  };

  const pushSeed = () => {
    git(path.join(root, 'seed'), ['push', 'origin', 'main']);
  };

  const run = async (settings?: { remote?: boolean; template?: typeof template }) =>
    await runModeTransition({
      argv: ['--owner', 'test-owner', '--repository', 'test-repository'],
      configFile: undefined,
      directory: local,
      display,
      from: 'create-example',
      rerunCommand: 'npx create-example',
      template,
      ...settings,
    });

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'bingo-history-'));
    local = path.join(root, 'local');
    remote = path.join(root, 'remotes/test-owner/test-repository');
    await fs.mkdir(local);
    await fs.mkdir(path.dirname(remote), { recursive: true });

    // Git hooks set variables such as GIT_DIR that would point at this repository.
    for (const key of Object.keys(process.env).filter((key) => key.startsWith('GIT_'))) {
      vi.stubEnv(key, undefined);
    }

    const config = path.join(root, 'gitconfig');
    await fs.writeFile(
      config,
      `
[commit]
  gpgSign = false
[init]
  defaultBranch = main
[url "${pathToFileURL(path.join(root, 'remotes')).href}/"]
  insteadOf = https://github.com/
[user]
  email = test@example.com
  name = Test
`,
    );
    vi.stubEnv('GIT_CONFIG_GLOBAL', config);
    vi.stubEnv('GIT_CONFIG_SYSTEM', config);

    mockNewGitHubRepository.mockImplementation(async () => {
      await createRemoteFromTemplate();
      pushSeed();
    });
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await fs.rm(root, { force: true, recursive: true });
  });

  describe('with a requested remote', () => {
    it('keeps existing commits and tags, and pushes a new commit after them', async () => {
      git(local, ['init']);
      await commit(local, { 'package.json': '{}' }, message);
      const work = await commit(local, { 'index.js': 'work' }, 'feat: real work');
      git(local, ['tag', 'v1.0.0']);

      expect(await run({ remote: true })).toMatchObject({ status: cliStatuses.success });

      expect(getMessages(local)).toEqual([message, 'feat: real work', message]);
      expect(git(local, ['rev-parse', 'HEAD~1'])).toBe(work);
      expect(git(local, ['tag'])).toBe('v1.0.0');
      expect(git(remote, ['rev-parse', 'main'])).toBe(git(local, ['rev-parse', 'main']));
    });

    it('keeps an only commit, even if it looks like one from GitHub', async () => {
      git(local, ['init']);
      const work = await commit(local, { 'package.json': '{}' }, 'Initial commit', gitHubCommitter);

      expect(await run({ remote: true })).toMatchObject({ status: cliStatuses.success });

      expect(getMessages(local)).toEqual([message, 'Initial commit']);
      expect(git(local, ['rev-parse', 'HEAD~1'])).toBe(work);
      expect(git(remote, ['rev-parse', 'main'])).toBe(git(local, ['rev-parse', 'main']));
    });

    it('pushes a single commit when there were none yet and a file is named HEAD', async () => {
      git(local, ['init']);
      await fs.writeFile(path.join(local, 'HEAD'), '');
      await fs.writeFile(path.join(local, 'package.json'), '{}');

      expect(await run({ remote: true })).toMatchObject({ status: cliStatuses.success });

      expect(getMessages(local)).toEqual([message]);
      expect(git(remote, ['rev-parse', 'main'])).toBe(git(local, ['rev-parse', 'main']));
    });

    it('pushes a first commit when there were no files yet', async () => {
      git(local, ['init']);

      expect(
        await run({ remote: true, template: { ...template, about: undefined } }),
      ).toMatchObject({ status: cliStatuses.success });

      expect(getMessages(local)).toEqual([message]);
      expect(git(remote, ['rev-parse', 'main'])).toBe(git(local, ['rev-parse', 'main']));
    });

    it("doesn't push to an existing origin with an unrecognized URL", async () => {
      await createRemoteFromTemplate();
      pushSeed();
      const existing = git(remote, ['rev-parse', 'main']);
      git(local, ['init']);
      git(local, ['remote', 'add', 'origin', 'backup.git']);
      git(root, ['clone', '--bare', remote, path.join(local, 'backup.git')]);
      await fs.writeFile(path.join(local, '.gitignore'), 'backup.git');
      await commit(local, { 'package.json': '{}' }, 'feat: real work');

      expect(await run({ remote: true })).toMatchObject({ status: cliStatuses.error });

      expect(mockNewGitHubRepository).not.toHaveBeenCalled();
      expect(git(path.join(local, 'backup.git'), ['rev-parse', 'main'])).toBe(existing);
    });

    it('adds a single commit after an existing one in a copy of the template', async () => {
      git(local, ['init']);
      const work = await commit(local, { 'package.json': templatePackage }, 'feat: real work');

      expect(await run({ remote: true })).toMatchObject({ status: cliStatuses.success });

      expect(getMessages(local)).toEqual([message, 'feat: real work']);
      expect(git(local, ['rev-parse', 'main~1'])).toBe(work);
      expect(git(remote, ['rev-parse', 'main'])).toBe(git(local, ['rev-parse', 'main']));
    });

    it('pushes existing commits as they are when the template changes nothing', async () => {
      git(local, ['init']);
      const work = await commit(
        local,
        { 'package.json': '{}', 'README.md': 'From the template' },
        'feat: real work',
      );

      expect(await run({ remote: true })).toMatchObject({ status: cliStatuses.success });

      expect(git(local, ['rev-parse', 'main'])).toBe(work);
      expect(git(remote, ['rev-parse', 'main'])).toBe(work);
    });

    it('commits uncommitted changes separately from existing commits and template changes', async () => {
      git(local, ['init']);
      const work = await commit(local, { 'package.json': '{}' }, 'feat: real work');
      await fs.writeFile(path.join(local, 'README.md'), 'Uncommitted');

      expect(await run({ remote: true })).toMatchObject({ status: cliStatuses.success });

      expect(getMessages(local)).toEqual([message, message, 'feat: real work']);
      expect(git(local, ['rev-parse', 'HEAD~2'])).toBe(work);
      expect(git(local, ['show', 'HEAD~1:README.md'])).toBe('Uncommitted');
      expect(git(local, ['show', 'HEAD:README.md'])).toBe('From the template');
      expect(git(remote, ['rev-parse', 'main'])).toBe(git(local, ['rev-parse', 'main']));
    });

    it('pushes a single commit when there were none yet', async () => {
      await fs.writeFile(path.join(local, 'package.json'), '{}');

      expect(await run({ remote: true })).toMatchObject({ status: cliStatuses.success });

      expect(getMessages(local)).toEqual([message]);
      expect(git(local, ['show', 'HEAD:README.md'])).toBe('From the template');
      expect(git(remote, ['rev-parse', 'main'])).toBe(git(local, ['rev-parse', 'main']));
    });
  });

  describe('with a clone of a repository made from the template', () => {
    it("replaces GitHub's initial commit when it's the only one", async () => {
      await createRemoteFromTemplate();
      pushSeed();
      git(root, ['clone', 'https://github.com/test-owner/test-repository', local]);

      expect(await run()).toMatchObject({ status: cliStatuses.success });

      expect(getMessages(local)).toEqual([message]);
      expect(git(local, ['ls-files'])).toBe('README.md');
      expect(git(remote, ['rev-parse', 'main'])).toBe(git(local, ['rev-parse', 'main']));
    });

    it("doesn't overwrite commits that are only on the remote", async () => {
      await createRemoteFromTemplate();
      pushSeed();
      git(root, ['clone', 'https://github.com/test-owner/test-repository', local]);
      const work = await commit(path.join(root, 'seed'), { 'index.js': 'work' }, 'feat: real work');
      pushSeed();
      git(local, ['fetch']);

      expect(await run()).toMatchObject({ status: cliStatuses.error });

      expect(git(remote, ['rev-parse', 'main'])).toBe(work);
      expect(logError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('run `git pull --rebase` before pushing'),
        }),
      );

      git(local, ['pull', '--rebase']);
      expect(getMessages(local)).toEqual([message, 'feat: real work', 'Initial commit']);
      expect(git(local, ['ls-files'])).toBe('README.md\nindex.js');
    });

    it.each([
      ['a full', []],
      ['a shallow', ['--depth', '1']],
    ])('adds a new commit after other commits in %s clone', async (_, cloneArgs) => {
      await createRemoteFromTemplate();
      const work = await commit(
        path.join(root, 'seed'),
        { 'index.js': 'work' },
        'Initial commit',
        gitHubCommitter,
      );
      pushSeed();
      git(root, ['clone', ...cloneArgs, pathToFileURL(remote).href, local]);
      git(local, ['remote', 'set-url', 'origin', 'https://github.com/test-owner/test-repository']);

      expect(await run()).toMatchObject({ status: cliStatuses.success });

      expect(getMessages(remote)).toEqual([message, 'Initial commit', 'Initial commit']);
      expect(git(remote, ['rev-parse', 'main~1'])).toBe(work);
      expect(git(remote, ['rev-parse', 'main'])).toBe(git(local, ['rev-parse', 'main']));
    });

    it('keeps an only commit that GitHub did not make', async () => {
      git(local, ['init']);
      const work = await commit(local, { 'package.json': templatePackage }, 'Initial commit');

      expect(await run()).toMatchObject({ status: cliStatuses.success });

      expect(getMessages(local)).toEqual([message, 'Initial commit']);
      expect(git(local, ['rev-parse', 'HEAD~1'])).toBe(work);
    });
  });
});

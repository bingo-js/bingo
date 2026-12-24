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

const display = {
  dumpItems: vi.fn(),
  item: vi.fn(),
  log: vi.fn(),
  logError: vi.fn(),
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

describe('runModeTransition with real Git repositories', { timeout: 30_000 }, () => {
  let root: string;
  let local: string;
  let remote: string;
  let seed: string;

  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();

  const commit = async (cwd: string, file: string, content: string, text: string) => {
    await fs.writeFile(path.join(cwd, file), content);
    git(cwd, 'add', '-A');
    git(cwd, 'commit', '--message', text);
    return git(cwd, 'rev-parse', 'HEAD');
  };

  const getMessages = (cwd: string) => git(cwd, 'log', '--format=%s', 'main').split('\n');

  const createGitHubRepository = async () => {
    git(root, 'init', '--bare', remote);
    git(root, 'clone', remote, seed);
    vi.stubEnv('GIT_COMMITTER_EMAIL', 'noreply@github.com');
    vi.stubEnv('GIT_COMMITTER_NAME', 'GitHub');
    await commit(seed, 'package.json', templatePackage, 'Initial commit');
    vi.stubEnv('GIT_COMMITTER_EMAIL', undefined);
    vi.stubEnv('GIT_COMMITTER_NAME', undefined);
    git(seed, 'push', 'origin', 'main');
  };

  const run = async (requestedRemote?: boolean) =>
    await runModeTransition({
      argv: ['--owner', 'test-owner', '--repository', 'test-repository'],
      configFile: undefined,
      directory: local,
      display,
      from: 'create-example',
      remote: requestedRemote,
      rerunCommand: 'npx create-example',
      template,
    });

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'bingo-history-'));
    local = path.join(root, 'local');
    remote = path.join(root, 'remotes/test-owner/test-repository');
    seed = path.join(root, 'seed');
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

    mockNewGitHubRepository.mockImplementation(createGitHubRepository);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await fs.rm(root, { force: true, recursive: true });
  });

  it('keeps existing commits and tags when creating a remote', async () => {
    git(local, 'init');
    const work = await commit(local, 'package.json', '{}', 'feat: real work');
    git(local, 'tag', 'v1.0.0');

    expect(await run(true)).toMatchObject({ status: cliStatuses.success });

    expect(getMessages(local)).toEqual([message, 'feat: real work']);
    expect(git(local, 'rev-parse', 'HEAD~1')).toBe(work);
    expect(git(local, 'tag')).toBe('v1.0.0');
    expect(git(remote, 'rev-parse', 'main')).toBe(git(local, 'rev-parse', 'main'));
  });

  it('pushes a single commit when creating a remote without existing commits', async () => {
    await fs.writeFile(path.join(local, 'package.json'), '{}');

    expect(await run(true)).toMatchObject({ status: cliStatuses.success });

    expect(getMessages(remote)).toEqual([message]);
    expect(git(remote, 'ls-tree', '--name-only', 'main')).toBe('README.md\npackage.json');
  });

  it("replaces GitHub's initial commit when it's the only one", async () => {
    await createGitHubRepository();
    git(root, 'clone', 'https://github.com/test-owner/test-repository', local);

    expect(await run()).toMatchObject({ status: cliStatuses.success });

    expect(getMessages(remote)).toEqual([message]);
    expect(git(remote, 'ls-tree', '--name-only', 'main')).toBe('README.md');
  });

  it('keeps commits that are only on the remote', async () => {
    await createGitHubRepository();
    git(root, 'clone', 'https://github.com/test-owner/test-repository', local);
    const work = await commit(seed, 'index.js', '', 'feat: real work');
    git(seed, 'push', 'origin', 'main');
    git(local, 'fetch');

    expect(await run()).toMatchObject({ status: cliStatuses.error });

    expect(git(remote, 'rev-parse', 'main')).toBe(work);
  });

  it('keeps commits that are missing from a shallow clone', async () => {
    await createGitHubRepository();
    const work = await commit(seed, 'index.js', '', 'feat: real work');
    git(seed, 'push', 'origin', 'main');
    git(root, 'clone', '--depth', '1', 'https://github.com/test-owner/test-repository', local);

    expect(await run()).toMatchObject({ status: cliStatuses.success });

    expect(getMessages(remote)).toEqual([message, 'feat: real work', 'Initial commit']);
    expect(git(remote, 'rev-parse', 'main~1')).toBe(work);
  });
});

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import path from 'node:path';

import { createSystemRunner } from 'bingo-systems';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getGitRepositoryType } from './getGitRepositoryType.ts';

describe(getGitRepositoryType, () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns "none" when git rev-parse --git-dir has no output', async () => {
    const runner = vi.fn().mockResolvedValueOnce({
      stdout: undefined,
    });

    const actual = await getGitRepositoryType(runner);

    expect(actual).toBe('none');
  });

  it('returns "none" when git rev-parse --git-dir has a fatal stdout', async () => {
    const runner = vi.fn().mockResolvedValueOnce({
      stdout: 'fatal: not a git repository ...',
    });

    const actual = await getGitRepositoryType(runner);

    expect(actual).toBe('none');
  });

  it('returns "root" when git rev-parse --git-dir returns just .git', async () => {
    const runner = vi.fn().mockResolvedValueOnce({
      stdout: '.git',
    });

    const actual = await getGitRepositoryType(runner);

    expect(actual).toBe('root');
  });

  it('returns "subdirectory" when git rev-parse --git-dir returns a subdirectory', async () => {
    const runner = vi.fn().mockResolvedValueOnce({
      stdout: '/parent/directory/.git',
    });

    const actual = await getGitRepositoryType(runner);

    expect(actual).toBe('subdirectory');
  });

  it(
    'only returns "root" for the main root of real repositories',
    { timeout: 30_000 },
    async () => {
      // Git hooks set variables such as GIT_DIR that would point at this repository.
      for (const key of Object.keys(process.env).filter((key) => key.startsWith('GIT_'))) {
        vi.stubEnv(key, undefined);
      }

      const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'bingo-repository-type-'));
      const git = (cwd: string, ...args: string[]) => {
        execFileSync(
          'git',
          [
            '-c',
            'commit.gpgSign=false',
            '-c',
            'core.hooksPath=/dev/null',
            '-c',
            'protocol.file.allow=always',
            '-c',
            'user.email=test@example.com',
            '-c',
            'user.name=Test',
            ...args,
          ],
          { cwd: path.join(directory, cwd), stdio: 'ignore' },
        );
      };
      const getType = async (cwd: string) =>
        await getGitRepositoryType(createSystemRunner(path.join(directory, cwd)));

      try {
        await fs.mkdir(path.join(directory, 'main/packages/web'), { recursive: true });
        await fs.writeFile(path.join(directory, 'main/packages/web/index.ts'), '');
        git('main', 'init');
        git('main', 'add', '-A');
        git('main', 'commit', '--message', 'Test');
        git('main', 'worktree', 'add', '../worktree');
        git('.', 'init', 'parent');
        git('parent', 'submodule', 'add', '../main', 'submodule');

        expect(await getType('main')).toBe('root');
        expect(await getType('main/packages/web')).toBe('subdirectory');
        expect(await getType('worktree')).toBe('subdirectory');
        expect(await getType('parent/submodule')).toBe('subdirectory');
      } finally {
        await fs.rm(directory, { force: true, recursive: true });
      }
    },
  );
});

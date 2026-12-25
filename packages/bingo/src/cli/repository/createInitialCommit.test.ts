import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import path from 'node:path';

import { createSystemRunner } from 'bingo-systems';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createInitialCommit } from './createInitialCommit.ts';

describe(createInitialCommit, () => {
  test('runs without --amend when amend is falsy', async () => {
    const runner = vi.fn();

    await createInitialCommit(runner, { push: false });

    expect(runner.mock.calls).toMatchInlineSnapshot(`
			[
			  [
			    "git add -A",
			  ],
			  [
			    "git commit --message feat:\\ initialized\\ repo\\ ✨ --no-gpg-sign",
			  ],
			]
		`);
  });

  test('runs with --amend when amend is true', async () => {
    const runner = vi.fn();

    await createInitialCommit(runner, { amend: true, push: false });

    expect(runner.mock.calls).toMatchInlineSnapshot(`
			[
			  [
			    "git add -A",
			  ],
			  [
			    "git commit --message feat:\\ initialized\\ repo\\ ✨ --amend --allow-empty --no-gpg-sign",
			  ],
			]
		`);
  });

  test('pushes to the remote when push is true', async () => {
    const runner = vi.fn();

    await createInitialCommit(runner, { push: true });

    expect(runner.mock.calls).toMatchInlineSnapshot(`
			[
			  [
			    "git add -A",
			  ],
			  [
			    "git commit --message feat:\\ initialized\\ repo\\ ✨ --no-gpg-sign",
			  ],
			  [
			    "git push -u origin main --force",
			  ],
			]
		`);
  });

  test('returns the error without committing when staging fails', async () => {
    const error = new Error('Oh no!');
    const runner = vi.fn().mockResolvedValueOnce(error);

    const actual = await createInitialCommit(runner, { push: true });

    expect(actual).toBe(error);
    expect(runner).toHaveBeenCalledExactlyOnceWith('git add -A');
  });

  describe('with real Git repositories', { timeout: 30_000 }, () => {
    let root: string;
    let local: string;
    let remote: string;

    const git = (cwd: string, ...args: string[]) =>
      execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();

    beforeEach(async () => {
      root = await fs.mkdtemp(path.join(os.tmpdir(), 'bingo-initial-commit-'));
      local = path.join(root, 'local');
      remote = path.join(root, 'remote.git');

      // Git hooks set variables such as GIT_DIR that would point at this repository.
      for (const key of Object.keys(process.env).filter((key) => key.startsWith('GIT_'))) {
        vi.stubEnv(key, undefined);
      }

      const config = path.join(root, 'gitconfig');
      await fs.writeFile(config, '[user]\nemail = test@example.com\nname = Test\n');
      vi.stubEnv('GIT_CONFIG_GLOBAL', config);

      git(root, 'init', '--bare', remote);
      git(root, 'init', '--initial-branch', 'main', local);
      git(local, 'remote', 'add', 'origin', remote);
      await fs.writeFile(path.join(local, 'old.txt'), '');
      git(local, 'add', '-A');
      git(local, 'commit', '--message', 'Initial commit');
    });

    afterEach(async () => {
      vi.unstubAllEnvs();
      await fs.rm(root, { force: true, recursive: true });
    });

    test.each([
      { amend: false, file: 'new.txt' },
      { amend: true, file: 'old.txt' },
    ])(
      "returns Git's error without pushing when a hook fails, amend is $amend, and $file is written",
      async ({ amend, file }) => {
        await fs.writeFile(path.join(local, file), '');
        await fs.writeFile(
          path.join(local, '.git/hooks/pre-commit'),
          '#!/bin/sh\necho "Hook failed." >&2\nexit 1\n',
          { mode: 0o755 },
        );

        const actual = await createInitialCommit(createSystemRunner(local), { amend, push: true });

        expect(actual?.message).toContain('Hook failed.');
        expect(git(remote, 'branch')).toBe('');
      },
    );

    test('pushes existing commits when there is nothing to commit', async () => {
      const actual = await createInitialCommit(createSystemRunner(local), { push: true });

      expect(actual).toBeUndefined();
      expect(git(remote, 'log', '--format=%s', 'main')).toBe('Initial commit');
    });

    test('pushes when amending leaves the commit without changes', async () => {
      await fs.rm(path.join(local, 'old.txt'));

      const actual = await createInitialCommit(createSystemRunner(local), {
        amend: true,
        push: true,
      });

      expect(actual).toBeUndefined();
      expect(git(remote, 'ls-tree', 'main')).toBe('');
    });
  });
});
